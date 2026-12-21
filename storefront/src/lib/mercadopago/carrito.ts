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
  /** Códigos de descuento aplicables que traía el carrito. */
  cupones: string[]
  moneda: string
}

type RespuestaCarrito = {
  data?: {
    cart?: {
      discountCodes: Array<{ code: string; applicable: boolean }>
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
            discountCodes { code applicable }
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

  const total = Number(Number(cart.cost.totalAmount.amount).toFixed(2))

  /**
   * EL DESCUENTO DE PEDIDO NO VIENE EN LAS LÍNEAS. HAY QUE REPARTIRLO.
   *
   * Medido contra un carrito real el 2026-12-21, con el cupón BL10 (10% de
   * pedido) sobre dos Pantanal:
   *
   *   cart.cost.totalAmount      12,958.20   ← ya con el 10% quitado
   *   línea.cost.totalAmount     14,398.00   ← SIN el 10%
   *   línea.discountAllocations  vacío
   *
   * O sea: un descuento automático de producto SÍ baja el total de la línea
   * (por eso este módulo divide `totalAmount` entre la cantidad), pero uno de
   * PEDIDO —que es lo que es un cupón— vive solo en el total del carrito.
   *
   * Sin repartirlo pasaba esto: la suma de líneas daba 14,398 contra un
   * carrito de 12,958.20, `cuentasCuadran` decía que no, y el servidor se
   * negaba a cobrar. El guardia hacía su trabajo —mejor no cobrar que cobrar
   * de más—, pero el resultado era que QUIEN APLICABA UN CUPÓN NO PODÍA PAGAR
   * con Mercado Pago. El cupón no es que no se aplicara: bloqueaba la compra.
   *
   * Se reparte en proporción a lo que pesa cada línea, y el unitario se trunca
   * a la baja (no se redondea) a propósito: así la suma nunca pasa del total
   * del carrito y el cliente no puede acabar pagando un centavo de más. Lo que
   * sobra —unos centavos en el peor caso— se queda a su favor.
   */
  const sumaLineas = Number(
    cart.lines.nodes.reduce((t, l) => t + Number(l.cost.totalAmount.amount), 0).toFixed(2)
  )
  if (sumaLineas > total + 0.005 && sumaLineas > 0) {
    const factor = total / sumaLineas
    cart.lines.nodes.forEach((l, i) => {
      const totalLinea = Number(l.cost.totalAmount.amount) * factor
      lineas[i].precioUnitario = Math.floor((totalLinea / l.quantity) * 100) / 100
    })
  }

  return {
    lineas,
    total,
    moneda: cart.cost.totalAmount.currencyCode,
    // Los cupones que el cliente aplicó, para que el pedido de Shopify los
    // deje por escrito. El precio ya va repartido arriba, así que NO se vuelven
    // a aplicar: se anotan, que es distinto.
    cupones: (cart.discountCodes ?? [])
      .filter((d) => d.applicable)
      .map((d) => d.code),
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
