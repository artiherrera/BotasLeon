import { SIZE_ATTR } from "@/lib/cart/line-size"
import type { Product } from "@/lib/shopify/types"

/**
 * Lo que hace falta para meter una pieza al carrito desde fuera de su ficha.
 *
 * Vive aquí, y no dentro de un componente, porque lo usan todos los sitios
 * donde se mete una pieza al carrito sin abrir su ficha: las tiras de
 * promoción (OpcionesCompra, SugerenciaCinto) y el selector de talla de la
 * ficha (ProductOptions).
 *
 * EL NOMBRE DEL ARCHIVO SE QUEDÓ VIEJO. Se llamó así por la página /combos,
 * que se quitó el 2026-12-01; esto no es la página ni se fue con ella — es el
 * manejo de tallas del que depende la ficha de cada bota. Renombrarlo a
 * `piezas.ts` tocaría siete importaciones y no cambia nada, así que se deja,
 * pero no hay que leerlo como "lo que queda de los combos".
 *
 * EL CATÁLOGO TIENE LAS TALLAS DE DOS MANERAS y las dos hay que atenderlas:
 * las botas las llevan en el metacampo `shopify.shoe-size` (son de variante
 * única) y los cintos como VARIANTE, en pulgadas. La primera versión de esto
 * solo leía el metacampo, así que a un cinto no le pedía medida y le mandaba
 * al taller siempre la primera variante —la 30— comprara quien comprara.
 */

/**
 * Lo MÍNIMO de un producto para pintarlo en una tarjeta de oferta y meterlo al
 * carrito. No es una optimización de manual: es peso real en cada página.
 *
 * Las tiras salen en TODAS las fichas de bota, así que lo que se les pase viaja
 * serializado dentro de cada una de las 113 fichas, y en el sitio en dólares
 * por partida doble (español e inglés). Pasando el producto entero —con su
 * descripción en HTML, sus veinte imágenes y todos sus metacampos— eso son
 * decenas de megas de puro relleno en la compilación, y el 2026-09-28 el
 * despliegue de botasleon.com reventó el tope de tamaño de Amplify.
 *
 * Aquí va solo lo que la tarjeta enseña (foto, nombre, precio) y lo que el
 * carrito necesita (variantes y tallas).
 */
export type Pieza = {
  id: string
  handle: string
  title: string
  featuredImage?: Product["featuredImage"]
  priceRange: { minVariantPrice: { amount: string; currencyCode: string } }
  options: Array<{ name: string; values: string[] }>
  variants: Array<{
    id: string
    availableForSale?: boolean
    selectedOptions?: Array<{ name: string; value: string }>
  }>
  shoeSizes?: Product["shoeSizes"]
  /** Para emparejar el cinto con el tono de la bota (SugerenciaCinto). */
  color?: Product["color"]
}

/** Deja el producto en los huesos con los que trabajan las tiras y el armador. */
export function aPieza(p: Product): Pieza {
  return {
    id: p.id,
    handle: p.handle,
    title: p.title,
    featuredImage: p.featuredImage,
    priceRange: { minVariantPrice: p.priceRange.minVariantPrice },
    options: p.options.map((o) => ({ name: o.name, values: o.values })),
    variants: p.variants.map((v) => ({
      id: v.id,
      availableForSale: v.availableForSale,
      selectedOptions: v.selectedOptions,
    })),
    shoeSizes: p.shoeSizes,
    color: p.color,
  }
}

/** Nombres con los que Shopify puede llamar a la opción de talla. */
const OPCION_TALLA = ["talla", "talla del calzado", "size", "medida"]

/**
 * La opción de VARIANTE que es la talla, si el producto la tiene así.
 *
 * EL CASO "Title". Dos de los cinco cintos de la promoción —El Bravo y El
 * Caporal— tienen la medida cargada en una opción que en Shopify se llama
 * "Title", con los valores 30, 32, 34, 36, 38, 40 y 42. Buscando solo por
 * nombre no se encontraba, así que `tallasDe` devolvía vacío: no se pintaban
 * medidas y `lineaDe` caía en la primera variante. Resultado: quien eligiera
 * esos dos cintos se llevaba SIEMPRE la 30, sin que nadie se lo preguntara.
 * Es el mismo error que ya costó una vez, por otra puerta.
 *
 * Por eso hay un segundo intento: una sola opción, más de un valor y TODOS
 * numéricos es una talla, se llame como se llame. El numérico es lo que evita
 * confundirla con un color o un material.
 */
export function opcionTalla(p: Pieza | null) {
  const porNombre = p?.options.find((o) => {
    const n = o.name.trim().toLowerCase()
    return OPCION_TALLA.includes(n) || n.includes("talla") || n.includes("medida")
  })
  if (porNombre) return porNombre

  const unica = p?.options.length === 1 ? p.options[0] : null
  if (
    unica &&
    unica.values.length > 1 &&
    unica.values.every((v) => Number.isFinite(parseFloat(v)))
  ) {
    return unica
  }
  return null
}

/** Tallas del producto, en orden numérico, vengan de la variante o del metacampo. */
export function tallasDe(p: Pieza | null): string[] {
  const opcion = opcionTalla(p)
  const valores = opcion
    ? opcion.values
    : (p?.shoeSizes?.references?.edges ?? [])
        .map((e) => e.node.fields.find((f) => f.key === "label")?.value ?? null)
        .filter((v): v is string => !!v)
  return [...valores].sort((a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0))
}

/**
 * Qué línea se manda al carrito para una talla dada.
 *
 * Con la talla como variante hay que encontrar ESA variante; con la talla en el
 * metacampo, el producto es de variante única y la talla viaja como atributo de
 * la línea. Devuelve null si la variante no existe o está agotada, para no
 * meter al carrito algo que el taller no puede surtir.
 */
export function lineaDe(
  p: Pieza,
  talla: string | null
): { merchandiseId: string; attributes?: Array<{ key: string; value: string }> } | null {
  const opcion = opcionTalla(p)
  if (opcion) {
    const v = p.variants.find((va) =>
      va.selectedOptions?.some((o) => o.name === opcion.name && o.value === talla)
    )
    if (!v || v.availableForSale === false) return null
    return { merchandiseId: v.id }
  }
  const v = p.variants[0]
  if (!v) return null
  return {
    merchandiseId: v.id,
    ...(talla ? { attributes: [{ key: SIZE_ATTR, value: talla }] } : {}),
  }
}

/**
 * "El Elegante en Venado Café" → "Venado Café".
 *
 * En una tarjeta de 108px el modelo se repite en todas y lo que distingue a
 * cada una es lo que va después del "en". Si el título no lo trae, se deja
 * entero.
 */
export function nombreCorto(titulo: string): string {
  const i = titulo.indexOf(" en ")
  return i > 0 ? titulo.slice(i + 4) : titulo
}
