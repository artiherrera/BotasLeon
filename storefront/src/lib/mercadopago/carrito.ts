import type { LineaIntento } from "./almacen"

/**
 * EL PRECIO SALE DEL CARRITO DE SHOPIFY. NUNCA DEL NAVEGADOR NI DEL PRODUCTO.
 *
 * Esta es la regla más importante de todo el cobro por Mercado Pago, y hay dos
 * razones distintas para ella:
 *
 * 1. CONTRA EL CLIENTE MALICIOSO. Si el navegador mandara los precios, cualquiera
 *    podría pedir una bota de $7,199 por $1 cambiando un número en la consola.
 *    Aquí el navegador manda SOLO el id del carrito; los importes se vuelven a
 *    pedir a Shopify desde el servidor.
 *
 * 2. CONTRA NOSOTROS MISMOS. Los descuentos automáticos de esta tienda —el 20%
 *    de «Ofertas de la semana», por ejemplo— NO existen en el producto: solo
 *    aparecen dentro de un carrito (`discountAllocations`). Una preferencia
 *    armada con el precio del producto cobraría $7,199 por una bota que el
 *    sitio anuncia en $5,759.20. Es el mismo principio sobre el que está
 *    construido el resto del sitio: no se calcula un descuento a mano, se le
 *    pregunta al carrito.
 *
 * LA TALLA VIAJA CON LA LÍNEA. En este catálogo la talla es un ATRIBUTO de
 * línea, no una variante (101 de 103 productos). Si no se arrastra desde aquí
 * hasta `orderCreate`, el taller recibe pedidos sin talla.
 */

const DOMINIO =
  process.env.SHOPIFY_STORE_DOMAIN || process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN || ""
const TOKEN =
  process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN ||
  process.env.NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN ||
  ""
const VERSION = process.env.SHOPIFY_API_VERSION || "2025-01"

export type CarritoVerificado = {
  lineas: LineaIntento[]
  total: number
  moneda: string
}

type RespuestaCarrito = {
  data?: {
    cart?: {
      cost: { totalAmount: { amount: string; currencyCode: string } }
      lines: {
        nodes: {
          quantity: number
          cost: {
            totalAmount: { amount: string }
            subtotalAmount: { amount: string }
            amountPerQuantity: { amount: string }
          }
          attributes: { key: string; value: string }[]
          merchandise: {
            id: string
            title: string
            availableForSale: boolean
            product: { title: string }
          }
        }[]
      }
    } | null
  }
  errors?: { message: string }[]
}

/**
 * Relee el carrito desde Shopify, en contexto México, y devuelve lo que la
 * caja cobraría de verdad. Devuelve null si el carrito no existe o está vacío.
 */
export async function verificarCarrito(cartId: string): Promise<CarritoVerificado | null> {
  if (!DOMINIO || !TOKEN) throw new Error("faltan credenciales de la Storefront API")

  const res = await fetch(`https://${DOMINIO}/api/${VERSION}/graphql.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": TOKEN,
    },
    // Sin caché: un precio de hace un minuto puede ser de la campaña anterior.
    cache: "no-store",
    body: JSON.stringify({
      query: `
        query ($id: ID!) @inContext(country: MX) {
          cart(id: $id) {
            cost { totalAmount { amount currencyCode } }
            lines(first: 100) {
              nodes {
                quantity
                cost {
                  totalAmount { amount }
                  subtotalAmount { amount }
                  amountPerQuantity { amount }
                }
                attributes { key value }
                merchandise {
                  ... on ProductVariant {
                    id
                    title
                    availableForSale
                    product { title }
                  }
                }
              }
            }
          }
        }
      `,
      variables: { id: cartId },
    }),
  })

  const json = (await res.json()) as RespuestaCarrito
  if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join("; "))
  const cart = json.data?.cart
  if (!cart || cart.lines.nodes.length === 0) return null

  const lineas: LineaIntento[] = cart.lines.nodes.map((l) => ({
    variantId: l.merchandise.id,
    cantidad: l.quantity,
    /**
     * EL UNITARIO SALE DE `totalAmount` DIVIDIDO ENTRE LA CANTIDAD, no de
     * `amountPerQuantity`. Lo cacé con una prueba contra un carrito real el
     * 2026-12-18 y es justo el fallo que este módulo existe para evitar:
     *
     *   carrito con 2 Pantanal (20% vivo) + 1 combo
     *   amountPerQuantity -> 2 x 7199 + 4899 = 19,297   ← precio de LISTA
     *   el carrito cobraba                     16,417.40
     *
     * `amountPerQuantity` es el precio de la unidad ANTES de los descuentos de
     * línea; el descuento automático solo aparece en `totalAmount`. Usar el
     * primero habría cobrado $2,879.60 de más en ese carrito —los dos 20% de
     * El Pantanal— con el sitio anunciando el precio rebajado en la ficha.
     */
    precioUnitario: Number((Number(l.cost.totalAmount.amount) / l.quantity).toFixed(2)),
    // El título del producto + el de la variante, que es lo que el comprador
    // reconoce en la pantalla de Mercado Pago.
    titulo:
      l.merchandise.title && l.merchandise.title !== "Default Title"
        ? `${l.merchandise.product.title} — ${l.merchandise.title}`
        : l.merchandise.product.title,
    atributos: l.attributes.map((a) => ({ clave: a.key, valor: a.value })),
  }))

  return {
    lineas,
    total: Number(Number(cart.cost.totalAmount.amount).toFixed(2)),
    moneda: cart.cost.totalAmount.currencyCode,
  }
}

/**
 * ¿Cuadran las cuentas?
 *
 * El encargo lo pide expresamente: «si el total del carrito y el de la
 * preferencia no cuadran, no se crea la preferencia». Se compara con un
 * centavo de tolerancia porque Mercado Pago redondea a dos decimales y la
 * suma de unitarios por cantidad puede diferir del total del carrito en el
 * último centavo sin que nadie se haya equivocado.
 *
 * Si la diferencia es mayor, algo de verdad va mal —un envío que se coló, un
 * descuento de pedido que no está repartido por línea— y entonces es mejor no
 * cobrar que cobrar de más.
 */
export function cuentasCuadran(c: CarritoVerificado): { ok: boolean; suma: number } {
  const suma = Number(
    c.lineas.reduce((t, l) => t + l.precioUnitario * l.cantidad, 0).toFixed(2)
  )
  // Un centavo de tolerancia POR LÍNEA: el unitario se redondea a dos
  // decimales y Mercado Pago multiplica unitario x cantidad, así que la suma
  // puede alejarse un centavo por línea sin que nadie se haya equivocado.
  const tolerancia = Math.max(0.01, c.lineas.length * 0.01)
  return { ok: Math.abs(suma - c.total) <= tolerancia, suma }
}
