import {
  MP_ACCESS_TOKEN,
  MP_MAX_MENSUALIDADES,
  MP_MONEDA,
  MP_WEBHOOK_SECRET,
} from "./config"
import type { Intento } from "./almacen"

/**
 * Cliente de Mercado Pago: crear la preferencia y volver a preguntar por un pago.
 *
 * Checkout Pro funciona por REDIRECCIÓN: el servidor crea una "preferencia"
 * —qué se vende, a cuánto y a quién— y manda al comprador al `init_point` que
 * devuelve Mercado Pago. El cobro ocurre allá; aquí no pasa ni un número de
 * tarjeta, que es justo lo que hace manejable esto sin certificación PCI.
 */

const BASE = "https://api.mercadopago.com"

async function mp<T>(ruta: string, init?: RequestInit): Promise<T> {
  if (!MP_ACCESS_TOKEN) throw new Error("sin MP_ACCESS_TOKEN")
  const res = await fetch(`${BASE}${ruta}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${MP_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(
      `Mercado Pago ${ruta} ${res.status}: ${JSON.stringify(json).slice(0, 300)}`
    )
  }
  return json as T
}

export type Preferencia = { id: string; init_point: string; sandbox_init_point?: string }

/**
 * Crea la preferencia de pago.
 *
 * LOS IMPORTES VIENEN YA VERIFICADOS contra el carrito de Shopify (ver
 * ./carrito.ts). Aquí no se calcula ningún precio ni se aplica ningún
 * descuento: solo se copia lo que la caja de Shopify dijo que cuesta.
 *
 * LA TALLA VA EN LA DESCRIPCIÓN DEL ARTÍCULO, por encargo del dueño. No es
 * adorno: la pantalla de Mercado Pago y el correo que manda son, para mucha
 * gente, el único comprobante que guardan; sin la talla ahí, una aclaración
 * por WhatsApp se vuelve la palabra de uno contra la del otro.
 *
 * ENVÍO GRATIS Y IVA INCLUIDO, así que no hay línea de envío ni de impuestos:
 * el total de la preferencia es exactamente el total del carrito.
 */
export async function crearPreferencia(opciones: {
  intento: Intento
  urlBase: string
  urlWebhook: string
}): Promise<Preferencia> {
  const { intento, urlBase, urlWebhook } = opciones

  const items = intento.lineas.map((l) => {
    const talla = l.atributos.find((a) => /talla|size/i.test(a.clave))?.valor
    return {
      id: l.variantId,
      title: l.titulo.slice(0, 250),
      description: (talla ? `Talla ${talla}` : "Botas León").slice(0, 250),
      quantity: l.cantidad,
      currency_id: MP_MONEDA,
      unit_price: l.precioUnitario,
    }
  })

  return mp<Preferencia>("/checkout/preferences", {
    method: "POST",
    body: JSON.stringify({
      items,
      payer: {
        name: intento.comprador.nombre,
        surname: intento.comprador.apellido,
        email: intento.comprador.correo,
        phone: { area_code: "52", number: intento.comprador.telefono },
        address: {
          zip_code: intento.comprador.cp,
          street_name: intento.comprador.calle,
        },
      },
      // El hilo que une este pago con el intento guardado. Sin esto, el aviso
      // del webhook sería un id suelto sin forma de saber qué se compró.
      external_reference: intento.referencia,
      notification_url: urlWebhook,
      back_urls: {
        success: `${urlBase}/es/pago/exito`,
        pending: `${urlBase}/es/pago/pendiente`,
        failure: `${urlBase}/es/pago/fallido`,
      },
      auto_return: "approved",
      statement_descriptor: "BOTAS LEON",
      payment_methods: {
        // Tope de mensualidades sin intereses, por encargo del dueño.
        installments: MP_MAX_MENSUALIDADES,
      },
      metadata: { origen: "botasleon-web", referencia: intento.referencia },
    }),
  })
}

export type PagoMP = {
  id: number
  status: "approved" | "pending" | "in_process" | "rejected" | "cancelled" | "refunded" | string
  status_detail?: string
  external_reference?: string
  transaction_amount?: number
  currency_id?: string
  payment_method_id?: string
  payer?: { email?: string }
}

/**
 * Vuelve a preguntarle a Mercado Pago por el pago.
 *
 * NUNCA SE CONFÍA EN EL CUERPO DEL AVISO, aunque la firma sea válida. La firma
 * dice "esto lo mandó Mercado Pago"; no dice que el JSON esté completo ni al
 * día. El estado bueno es el que responde la API cuando se le pregunta por el
 * id, y es además la única forma de ver un pago que pasó de pendiente a
 * aprobado entre un aviso y otro.
 */
export async function consultarPago(pagoId: string): Promise<PagoMP> {
  return mp<PagoMP>(`/v1/payments/${encodeURIComponent(pagoId)}`)
}

/** ¿Está todo lo necesario para cobrar? Para avisar claro en los registros. */
export function faltaAlgo(): string | null {
  if (!MP_ACCESS_TOKEN) return "MP_ACCESS_TOKEN"
  if (!MP_WEBHOOK_SECRET) return "MP_WEBHOOK_SECRET"
  return null
}
