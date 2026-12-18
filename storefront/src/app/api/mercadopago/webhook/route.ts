import { NextResponse } from "next/server"
import { firmaValida } from "@/lib/mercadopago/firma"
import { consultarOrden, consultarPago, montoCobrado, ordenPagada } from "@/lib/mercadopago/api"
import {
  anotarPedido,
  leerIntento,
  pedidoDePago,
  soltarCandado,
  tomarCandado,
} from "@/lib/mercadopago/almacen"
import { crearPedido } from "@/lib/mercadopago/pedido"
import { purchaseAMeta } from "@/lib/mercadopago/meta"
import { MP_CONFIGURADO } from "@/lib/mercadopago/config"

/**
 * POST /api/mercadopago/webhook — el aviso de que alguien pagó.
 *
 * ── LA REGLA QUE MANDA SOBRE TODAS ────────────────────────────────────────
 *
 * UN PAGO, UN PEDIDO. Mercado Pago reintenta los avisos —si tardamos, si
 * respondemos mal, o simplemente porque sí— y también manda varios cuando el
 * pago cambia de estado. Dos pedidos por un cobro es un par de botas regalado.
 *
 * ── EL ORDEN DE LOS PASOS NO ES CASUAL ────────────────────────────────────
 *
 *   1. FIRMA primero. La URL es pública; sin verificar, cualquiera inventa un
 *      pago aprobado. Es la cerradura.
 *   2. PREGUNTAR A MERCADO PAGO, sin confiar en el cuerpo del aviso. La firma
 *      dice quién lo mandó, no que el contenido esté al día.
 *   3. CANDADO antes de crear nada, con escritura condicional.
 *   4. CREAR EL PEDIDO.
 *   5. Si la creación falla, SOLTAR EL CANDADO y devolver 500 para que Mercado
 *      Pago reintente. Sin esto, el reintento vería el candado puesto, creería
 *      que el pedido existe, y el cliente se quedaría pagado y sin pedido.
 *
 * ── QUÉ SE RESPONDE Y POR QUÉ ─────────────────────────────────────────────
 *
 * 200 a todo lo que no haya que reintentar —pagos pendientes, rechazados,
 * avisos repetidos, avisos de otros temas—, porque un 500 hace que Mercado
 * Pago vuelva a llamar cada pocos minutos durante horas. 500 SOLO cuando de
 * verdad queremos que vuelva.
 */

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  const url = new URL(req.url)

  let cuerpo: Record<string, unknown> = {}
  try {
    cuerpo = (await req.json()) as Record<string, unknown>
  } catch {
    /* Mercado Pago a veces avisa solo por query string. */
  }

  const tipo = String(cuerpo.type ?? cuerpo.topic ?? url.searchParams.get("type") ?? url.searchParams.get("topic") ?? "")
  const datos = (cuerpo.data ?? {}) as { id?: string | number }
  const pagoId = String(
    datos.id ?? url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? ""
  )

  // 1. LA CERRADURA.
  const firma = firmaValida({
    firma: req.headers.get("x-signature"),
    requestId: req.headers.get("x-request-id"),
    dataId: pagoId || null,
  })
  if (!firma.valida) {
    console.warn(`[mercadopago] aviso rechazado: ${firma.motivo}`)
    return NextResponse.json({ error: "firma inválida" }, { status: 401 })
  }

  /**
   * QUÉ AVISOS SE ATIENDEN.
   *
   * ── ESTO ESTUVO MAL Y HABRÍA COSTADO TODAS LAS VENTAS ────────────────
   *
   * Aquí decía `if (!/payment/i.test(tipo)) ignorar`. Con la API de Orders el
   * aviso llega con **`type: "order"`**, así que el filtro los tiraba TODOS:
   * el cobro entraba en Mercado Pago, el webhook respondía 200 tan contento y
   * en Shopify no aparecía ningún pedido. Sin un solo error en ninguna parte.
   *
   * Lo cazó una prueba de avisos firmados a mano contra el webhook en vivo,
   * el 2026-12-18, minutos después de encender el cobro real. No se habría
   * visto de otra forma hasta que un cliente reclamara su par.
   *
   * `merchant_order` sí se ignora: es el aviso del carrito de Mercado Libre,
   * otra cosa. Y se ignora por nombre exacto, no por contener "order".
   */
  const atendible = /^(order|payment)$/i.test(tipo) || /payment/i.test(tipo)
  if (tipo && !atendible) return NextResponse.json({ ok: true, ignorado: tipo })
  if (!pagoId) return NextResponse.json({ ok: true, ignorado: "sin id" })

  if (!MP_CONFIGURADO) {
    console.error("[mercadopago] aviso recibido pero faltan credenciales")
    return NextResponse.json({ error: "no configurado" }, { status: 503 })
  }

  try {
    /**
     * 2. LA VERDAD SE LA PREGUNTAMOS A MERCADO PAGO.
     *
     * El aviso puede traer un id de ORDEN (empieza por ORD) o uno de PAGO. Con
     * la API de Orders lo normal es la orden, pero Mercado Pago también manda
     * avisos del tema `payment`. Se atienden los dos y se acaba siempre con la
     * ORDEN en la mano, que es la que trae `external_reference`.
     */
    let orden
    if (/^ORD/i.test(pagoId)) {
      orden = await consultarOrden(pagoId)
    } else {
      const pago = await consultarPago(pagoId)
      const idOrden = pago.order?.id
      orden = idOrden
        ? await consultarOrden(idOrden)
        : {
            id: String(pago.id),
            status: pago.status,
            external_reference: pago.external_reference,
            total_amount: pago.transaction_amount?.toFixed(2),
          }
    }

    if (!ordenPagada(orden)) {
      // Pendiente (OXXO, efectivo) o rechazado. El intento ya está guardado;
      // cuando el pago se apruebe llegará otro aviso y entonces sí se crea el
      // pedido. Encargo del dueño: nada se crea antes de `approved`.
      console.log(`[mercadopago] ${pagoId} en estado ${orden.status}, no se crea pedido`)
      return NextResponse.json({ ok: true, estado: orden.status })
    }

    const referencia = orden.external_reference
    if (!referencia) {
      console.error(`[mercadopago] ${pagoId} pagado SIN external_reference`)
      return NextResponse.json({ ok: true, aviso: "sin referencia" })
    }

    // 3. EL CANDADO. Si no lo ganamos, otro aviso ya está en ello o ya terminó.
    const nuestro = await tomarCandado(pagoId, referencia)
    if (!nuestro) {
      const yaCreado = await pedidoDePago(pagoId)
      console.log(`[mercadopago] aviso repetido de ${pagoId}; pedido ${yaCreado ?? "en curso"}`)
      return NextResponse.json({ ok: true, repetido: true, pedido: yaCreado })
    }

    try {
      const intento = await leerIntento(referencia)
      if (!intento) throw new Error(`no hay intento guardado para ${referencia}`)

      // 4. EL PEDIDO.
      const pedido = await crearPedido({
        intento,
        pago: {
          id: orden.id,
          status: orden.status,
          external_reference: referencia,
          transaction_amount: montoCobrado(orden) ?? intento.total,
          payment_method_id: orden.transactions?.payments?.[0]?.payment_method?.id,
        },
      })
      await anotarPedido(pagoId, pedido.id)
      console.log(`[mercadopago] pago ${pagoId} -> pedido ${pedido.name} (${pedido.id})`)

      // Marketing al final y sin poder romper nada.
      await purchaseAMeta({
        pagoId,
        valor: montoCobrado(orden) ?? intento.total,
        moneda: intento.moneda,
        correo: intento.comprador.correo,
        telefono: intento.comprador.telefono,
        nombre: intento.comprador.nombre,
        apellido: intento.comprador.apellido,
        cp: intento.comprador.cp,
        ciudad: intento.comprador.ciudad,
      })

      return NextResponse.json({ ok: true, pedido: pedido.name })
    } catch (e) {
      // 5. SE SUELTA EL CANDADO. Sin esto el cliente queda pagado y sin pedido.
      await soltarCandado(pagoId)
      throw e
    }
  } catch (e) {
    console.error(`[mercadopago] fallo procesando ${pagoId}:`, (e as Error).message)
    // 500 a propósito: queremos que Mercado Pago vuelva a avisar.
    return NextResponse.json({ error: "fallo al procesar" }, { status: 500 })
  }
}
