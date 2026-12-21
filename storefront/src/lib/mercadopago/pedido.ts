import { ETIQUETA_PEDIDO, ETIQUETA_SIN_EXISTENCIA, MP_MONEDA } from "./config"
import { tokenAdmin } from "@/lib/shopify/admin-token"
import { ESTADOS_MX } from "./estados-mx"
import type { Intento } from "./almacen"
import type { PagoMP } from "./api"

/**
 * Crea el pedido en Shopify cuando Mercado Pago confirma que pagaron.
 *
 * LA FORMA DE ESTA MUTACIÓN ESTÁ VALIDADA CONTRA EL ESQUEMA REAL de Shopify
 * (2026-12-18), sin ejecutarla: se mandó con un campo centinela inválido, de
 * modo que la validación la rechazara entera antes de enviarla y de paso
 * listara cualquier otro error. Solo se quejó del centinela. Así que
 * `customAttributes` en las líneas, `transactions` con `gateway` y
 * `inventoryBehaviour` son correctos y no hay que descubrirlo cobrando.
 *
 * TRES DECISIONES DEL DUEÑO, ESCRITAS AQUÍ PARA QUE NO SE PIERDAN:
 *
 *   1. LA TALLA VIAJA COMO `customAttributes`. En este catálogo la talla es un
 *      atributo de línea y no una variante (101 de 103 productos). Sin esto el
 *      taller recibe pedidos sin saber qué número hacer.
 *
 *   2. NO SE APARTA INVENTARIO. El par se le pide al taller cuando entra el
 *      pedido. Por eso `DECREMENT_IGNORING_POLICY`: descuenta aunque quede en
 *      negativo, en vez de rechazar la creación.
 *
 *   3. SI YA NO HAY EXISTENCIA, EL PEDIDO SE CREA IGUAL y se marca con
 *      `revisar-existencia`. Un pago cobrado sin pedido es el peor final
 *      posible: el cliente pagó y no hay rastro de qué quería.
 */

const DOMINIO =
  process.env.SHOPIFY_STORE_DOMAIN || process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN || ""
const VERSION = process.env.SHOPIFY_ADMIN_API_VERSION || "2025-01"

type RespuestaAdmin<T> = { data?: T; errors?: { message: string }[] }

async function admin<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  // El token dura 24 h y se renueva solo. Ver lib/shopify/admin-token.ts.
  const token = await tokenAdmin()
  const res = await fetch(`https://${DOMINIO}/admin/api/${VERSION}/graphql.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": token,
    },
    cache: "no-store",
    body: JSON.stringify({ query, variables }),
  })
  const json = (await res.json()) as RespuestaAdmin<T>
  if (!res.ok) throw new Error(`Admin API ${res.status}`)
  if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join("; "))
  if (!json.data) throw new Error("Admin API sin datos")
  return json.data
}

/**
 * ¿Queda existencia de todo lo del pedido?
 *
 * Solo sirve para decidir la ETIQUETA de aviso; el pedido se crea pase lo que
 * pase. Si la consulta falla, se da por buena: un fallo al mirar el inventario
 * no puede impedir que se registre un pago que ya se cobró.
 */
export async function faltaExistencia(variantIds: string[]): Promise<boolean> {
  try {
    const data = await admin<{ nodes: ({ inventoryQuantity?: number | null } | null)[] }>(
      `query ($ids: [ID!]!) {
        nodes(ids: $ids) {
          ... on ProductVariant { inventoryQuantity }
        }
      }`,
      { ids: variantIds }
    )
    return data.nodes.some((n) => n && typeof n.inventoryQuantity === "number" && n.inventoryQuantity <= 0)
  } catch {
    return false
  }
}

export type PedidoCreado = { id: string; name: string }

export async function crearPedido(opciones: {
  intento: Intento
  pago: PagoMP
}): Promise<PedidoCreado> {
  const { intento, pago } = opciones
  const c = intento.comprador

  const sinExistencia = await faltaExistencia(intento.lineas.map((l) => l.variantId))
  const etiquetas = [ETIQUETA_PEDIDO, ...(sinExistencia ? [ETIQUETA_SIN_EXISTENCIA] : [])]

  // Lo COBRADO manda sobre lo calculado: si por lo que sea Mercado Pago cobró
  // otra cosa, la transacción del pedido tiene que decir lo que de verdad
  // entró, o la contabilidad no cuadra nunca.
  const cobrado = Number((pago.transaction_amount ?? intento.total).toFixed(2))

  const data = await admin<{
    orderCreate: { order: PedidoCreado | null; userErrors: { field: string[]; message: string }[] }
  }>(
    `mutation ($order: OrderCreateOrderInput!, $options: OrderCreateOptionsInput) {
      orderCreate(order: $order, options: $options) {
        userErrors { field message }
        order { id name }
      }
    }`,
    {
      order: {
        email: c.correo,
        phone: `+52${c.telefono.replace(/\D/g, "").slice(-10)}`,
        currency: MP_MONEDA,
        financialStatus: "PAID",
        tags: etiquetas,
        note: [
          `Pago por Mercado Pago. payment_id ${pago.id}.`,
          `Referencia ${intento.referencia}.`,
          pago.payment_method_id ? `Medio: ${pago.payment_method_id}.` : "",
          /* EL CUPÓN SE ANOTA, NO SE APLICA.
             El descuento ya viene repartido en el `priceSet` de cada línea
             (ver carrito.ts), así que pasarlo aquí como `discountCode` lo
             descontaría DOS veces. Pero sin dejarlo escrito, el pedido llega
             con unos precios raros y nadie sabe de dónde salieron. */
          intento.cupones?.length ? `Cupón: ${intento.cupones.join(", ")}.` : "",
          sinExistencia ? "OJO: alguna variante estaba sin existencia al cobrar." : "",
        ]
          .filter(Boolean)
          .join(" "),
        lineItems: intento.lineas.map((l) => ({
          variantId: l.variantId,
          quantity: l.cantidad,
          priceSet: {
            shopMoney: { amount: l.precioUnitario.toFixed(2), currencyCode: MP_MONEDA },
          },
          customAttributes: l.atributos.map((a) => ({ key: a.clave, value: a.valor })),
        })),
        customer: {
          toUpsert: {
            email: c.correo,
            firstName: c.nombre,
            lastName: c.apellido,
            phone: `+52${c.telefono.replace(/\D/g, "").slice(-10)}`,
          },
        },
        shippingAddress: {
          firstName: c.nombre,
          lastName: c.apellido,
          address1: c.calle,
          address2: c.colonia,
          zip: c.cp,
          city: c.ciudad,
          provinceCode: ESTADOS_MX[c.estado] ?? undefined,
          countryCode: "MX",
          phone: `+52${c.telefono.replace(/\D/g, "").slice(-10)}`,
        },
        transactions: [
          {
            kind: "SALE",
            status: "SUCCESS",
            gateway: "Mercado Pago",
            amountSet: { shopMoney: { amount: cobrado.toFixed(2), currencyCode: MP_MONEDA } },
          },
        ],
      },
      options: {
        // Descuenta aunque quede en negativo: no se aparta inventario y el par
        // se le pide al taller cuando entra el pedido.
        inventoryBehaviour: "DECREMENT_IGNORING_POLICY",
        sendReceipt: true,
      },
    }
  )

  const errores = data.orderCreate.userErrors
  if (errores.length || !data.orderCreate.order) {
    throw new Error(
      `orderCreate rechazado: ${errores.map((e) => `${e.field?.join(".")}: ${e.message}`).join("; ")}`
    )
  }
  return data.orderCreate.order
}
