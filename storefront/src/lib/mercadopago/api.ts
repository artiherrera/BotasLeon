import { randomUUID } from "node:crypto"
import { MP_ACCESS_TOKEN, MP_WEBHOOK_SECRET } from "./config"
import type { Intento } from "./almacen"

/**
 * Cliente de Mercado Pago — API de ORDERS (no la de Preferencias).
 *
 * La aplicación se creó con Checkout Pro **vía API de Orders**, así que se usa
 * `POST /v1/orders` y se manda al comprador al `checkout_url` que devuelve.
 * No hay `preference_id` ni `init_point`.
 *
 * ── LA FORMA DE ESTE CUERPO NO SALE DE LA DOCUMENTACIÓN: SALE DE PROBARLA ──
 *
 * El 2026-12-18 se fue llamando a la API de verdad con el token de prueba
 * hasta que aceptó. Lo que se aprendió, y que la documentación no decía o
 * decía a medias:
 *
 *   · `X-Idempotency-Key` es OBLIGATORIA. Sin ella responde 400. Es una suerte:
 *     de regalo evita que un doble clic en el botón cree dos órdenes.
 *   · `transactions` NO va. Eso es de Checkout API (transparente); mandarlo
 *     exige `payment_method`, que en Checkout Pro lo elige el comprador.
 *   · `type_config` no existe aquí. Rechazado.
 *   · El aviso NO se configura por orden: `integration_data.notification_url`
 *     está rechazado. **La URL del webhook se pone en el panel de Mercado
 *     Pago**, en la aplicación. Si nadie la pone, no llega ningún aviso y
 *     ningún pago se convierte en pedido.
 *   · LAS MENSUALIDADES NO SE PUEDEN TOPAR DESDE AQUÍ. Ni
 *     `config.online.installments` ni `config.online.payment_methods` existen.
 *     El encargo pedía un máximo de 3; con esta API hay que ponerlo en el
 *     panel, si es que se puede. QUEDA PENDIENTE DE CONFIRMAR.
 *   · `items[].external_code` tiene tope de 30 caracteres. Un GID de Shopify
 *     (`gid://shopify/ProductVariant/123…`) mide más y lo rechaza, así que va
 *     solo el número.
 *   · `config.online` sí acepta `success_url`, `pending_url`, `failure_url` y
 *     `callback_url`.
 *
 * Respuesta de creación (201): `id` (ORDTST01…), `checkout_url`, `status`
 * ("created"), `external_reference`, `total_amount`, `currency`.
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
    throw new Error(`Mercado Pago ${ruta} ${res.status}: ${JSON.stringify(json).slice(0, 400)}`)
  }
  return json as T
}

export type OrdenMP = {
  id: string
  status: string
  status_detail?: string
  external_reference?: string
  total_amount?: string
  currency?: string
  checkout_url?: string
  transactions?: {
    payments?: {
      id?: string
      status?: string
      status_detail?: string
      amount?: string
      payment_method?: { id?: string; type?: string }
    }[]
  } | null
}

/** Solo el número del GID de Shopify: `external_code` no admite más de 30. */
function codigoCorto(variantId: string): string {
  return (variantId.split("/").pop() ?? variantId).slice(0, 30)
}

/**
 * Crea la orden y devuelve a dónde mandar al comprador.
 *
 * LOS IMPORTES VIENEN YA VERIFICADOS contra el carrito de Shopify (ver
 * ./carrito.ts). Aquí no se calcula ningún precio.
 *
 * LA TALLA VA EN LA DESCRIPCIÓN DEL ARTÍCULO, por encargo del dueño: la
 * pantalla de Mercado Pago y su correo son, para mucha gente, el único
 * comprobante que guardan.
 *
 * LA CLAVE DE IDEMPOTENCIA ES LA REFERENCIA DEL INTENTO, no un uuid al azar:
 * así, si el comprador le da dos veces al botón, Mercado Pago devuelve la
 * misma orden en vez de crear dos.
 */
export async function crearOrden(opciones: {
  intento: Intento
  urlBase: string
}): Promise<OrdenMP> {
  const { intento, urlBase } = opciones
  const c = intento.comprador

  const items = intento.lineas.map((l) => {
    const talla = l.atributos.find((a) => /talla|size/i.test(a.clave))?.valor
    return {
      title: l.titulo.slice(0, 250),
      description: (talla ? `Talla ${talla}` : "Botas León").slice(0, 250),
      quantity: l.cantidad,
      unit_price: l.precioUnitario.toFixed(2),
      external_code: codigoCorto(l.variantId),
    }
  })

  return mp<OrdenMP>("/v1/orders", {
    method: "POST",
    headers: { "X-Idempotency-Key": intento.referencia },
    body: JSON.stringify({
      type: "online",
      processing_mode: "manual",
      total_amount: intento.total.toFixed(2),
      external_reference: intento.referencia,
      // Un día para pagar. Cubre de sobra el OXXO, que puede tardar días en
      // acreditarse pero se paga en el momento.
      expiration_time: "PT24H",
      payer: {
        email: c.correo,
        first_name: c.nombre,
        last_name: c.apellido,
        phone: { area_code: "52", number: c.telefono },
      },
      items,
      config: {
        online: {
          success_url: `${urlBase}/es/pago/exito`,
          pending_url: `${urlBase}/es/pago/pendiente`,
          failure_url: `${urlBase}/es/pago/fallido`,
        },
      },
    }),
  })
}

/** La orden, preguntada por su id. */
export async function consultarOrden(ordenId: string): Promise<OrdenMP> {
  return mp<OrdenMP>(`/v1/orders/${encodeURIComponent(ordenId)}`)
}

export type PagoMP = {
  id: number | string
  status: string
  status_detail?: string
  external_reference?: string
  transaction_amount?: number
  currency_id?: string
  payment_method_id?: string
  order?: { id?: string }
}

/** Un pago suelto, para cuando el aviso trae un id de pago y no de orden. */
export async function consultarPago(pagoId: string): Promise<PagoMP> {
  return mp<PagoMP>(`/v1/payments/${encodeURIComponent(pagoId)}`)
}

/**
 * ¿Esta orden está pagada de verdad?
 *
 * Se mira por los DOS lados porque la API de Orders es nueva y el nombre del
 * estado final puede variar: o la orden entera queda `processed`, o alguno de
 * sus pagos queda `approved`. Con cualquiera de los dos se da por buena; con
 * ninguno, no se crea nada.
 *
 * PENDIENTE DE CONFIRMAR con un pago de prueba de punta a punta: hasta que
 * alguien pague de verdad no se puede ver el valor exacto que devuelve.
 */
export function ordenPagada(o: OrdenMP): boolean {
  if (/^(processed|paid|approved|accredited)$/i.test(o.status ?? "")) return true
  return (o.transactions?.payments ?? []).some((p) => /^(approved|accredited)$/i.test(p.status ?? ""))
}

/** Lo que de verdad se cobró, para que la transacción del pedido no mienta. */
export function montoCobrado(o: OrdenMP): number | null {
  const pagos = o.transactions?.payments ?? []
  const suma = pagos
    .filter((p) => /^(approved|accredited)$/i.test(p.status ?? ""))
    .reduce((t, p) => t + Number(p.amount ?? 0), 0)
  if (suma > 0) return Number(suma.toFixed(2))
  const total = Number(o.total_amount ?? NaN)
  return Number.isFinite(total) ? total : null
}

/** ¿Falta algo para poder cobrar? Para avisar claro en los registros. */
export function faltaAlgo(): string | null {
  if (!MP_ACCESS_TOKEN) return "MP_ACCESS_TOKEN"
  if (!MP_WEBHOOK_SECRET) return "MP_WEBHOOK_SECRET"
  return null
}

/** Una clave de idempotencia nueva, para reintentos deliberados. */
export const claveIdempotencia = () => randomUUID()
