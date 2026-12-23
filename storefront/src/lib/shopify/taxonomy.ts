/**
 * Taxonomía interna del catálogo — qué cuenta como bota y qué como accesorio.
 *
 * Discriminador: Shopify `productType` (campo "Tipo" en la UI admin). Es la
 * fuente de verdad porque ya lo usamos en las sub-rutas /hombre/vaqueras etc.
 * y viene en el PRODUCT_CARD_FRAGMENT sin queries extras.
 *
 * Reglas:
 *  - Una bota DEBE tener productType ∈ BOOT_PRODUCT_TYPES para aparecer en
 *    "Lo más nuevo", /hombre, /mujer, /nino.
 *  - Un accesorio DEBE tener productType ∈ ACCESSORY_PRODUCT_TYPES para
 *    aparecer en /accesorios y sus sub-rutas.
 *  - Un producto con productType vacío o desconocido NO aparece en ninguna
 *    sección de catálogo (sí en /products y búsqueda) — fail-safe.
 *
 * Cuando se agregue una nueva categoría (ej. "Bolsas"), basta con sumarla
 * acá y el nav + sub-rutas la reconocen. /accesorios usa la lista completa.
 */

export const BOOT_PRODUCT_TYPES = [
  "Vaqueras",
  "Clásicas",
  "Rancho",
  "Largas",
  "Exóticas",
  "Botines",
] as const

export type BootProductType = (typeof BOOT_PRODUCT_TYPES)[number]

export const ACCESSORY_PRODUCT_TYPES = [
  "Cinturones",
  "Sombreros",
  "Carteras",
  "Cuidado del cuero",
] as const

export type AccessoryProductType = (typeof ACCESSORY_PRODUCT_TYPES)[number]

/**
 * LOS COMBOS: BOTA Y CINTURÓN EN UN SOLO PRODUCTO.
 *
 * No son botas ni accesorios, son una tercera cosa, y por eso tienen su propio
 * `productType` en Shopify ("Combos") y su propia sección. Lo que trae un
 * combo de verdad son DOS piezas, así que:
 *
 *  - NO entra en /hombre, /mujer, /nino ni en "Lo más nuevo" de la portada:
 *    esas rejillas son de calzado y `isBoot` ya lo deja fuera solo.
 *  - NO entra en /accesorios por lo mismo.
 *  - NO entra en /products ("Todas las botas"): lo decidió el dueño el
 *    2026-12-07. Son lo más nuevo del catálogo y, sin filtro, los quince
 *    ocupaban las quince primeras tarjetas y enterraban las botas que se
 *    anuncian.
 *  - NO entra en el catálogo impreso (scripts/generate-catalog.mjs lo filtra
 *    con su propia lista de tipos): su etiqueta de tallas asume un número
 *    mexicano y un combo lleva dos medidas, bota y cintura.
 *  - SÍ entra en la búsqueda, en su sección /combos, y tiene ficha propia.
 *
 * SOLO EXISTEN EN EL MERCADO MEXICANO. Medido contra la Storefront API el
 * 2026-12-07: en contexto US la consulta devuelve cero y la ficha llega nula.
 * Por eso la sección y su pestaña del menú se encienden con DATOS (ver
 * `hayCombos` y lib/combos/contexto), no con `isMX`: el día que el dueño los
 * sume al mercado en dólares, botasleon.com los enseña sin tocar código.
 */
export const COMBO_PRODUCT_TYPE = "Combos"

/**
 * LAS CHAMARRAS: NI BOTA, NI ACCESORIO, NI COMBO.
 *
 * Cinco productos de hombre con `productType` "Chamarras" (biker, clásica,
 * bomber y dos sobrecamisas). Son ropa, y eso cambia tres cosas que en este
 * código estaban atadas a "todo lo que se vende aquí es calzado":
 *
 *  - SU TALLA ES S/M/L/XL/XXL Y ES UNA VARIANTE DE VERDAD, no el metacampo
 *    que usan 101 de las 103 botas. No pasa por la escala mexicana ni se
 *    convierte a US: `usaEscalaDeCalzado()` ya las deja fuera sola por no
 *    estar en esta lista, y conviene que siga siendo así por omisión y no
 *    por una excepción escrita.
 *  - NO CUENTAN PARA EL CINTO A MITAD DE PRECIO. Sale gratis: la promoción
 *    pregunta por `isBoot()`, y una chamarra no lo es.
 *  - SÍ ENTRAN EN /hombre, junto a las botas y con su propio filtro. Es la
 *    única rejilla de género que mezcla, y por eso `getProductsByTaxonomy`
 *    lo pide explícitamente en vez de que se cuele por descuido en /mujer o
 *    en "Lo más nuevo".
 *
 * El filtro de la barra lateral las etiqueta con `CHAMARRA_STYLE_LABEL`: el
 * facete "estilo" se alimenta del metacampo `boot-style`, que una chamarra no
 * tiene, así que sin esto no saldrían como opción Y ADEMÁS desaparecerían en
 * cuanto alguien marcara cualquier otro estilo.
 */
export const CHAMARRA_PRODUCT_TYPE = "Chamarras"

/** Como se llama en el filtro. Es el mismo texto que el tipo, a propósito. */
export const CHAMARRA_STYLE_LABEL = "Chamarras"

export function isChamarra(product: { productType?: string | null }): boolean {
  return (product.productType ?? "").trim() === CHAMARRA_PRODUCT_TYPE
}

export function isCombo(product: { productType?: string | null }): boolean {
  return (product.productType ?? "").trim() === COMBO_PRODUCT_TYPE
}

// Slug ↔ productType mapping para sub-rutas /accesorios/[categoria].
// Slugs SIN acentos para URLs limpias e indexables.
export const ACCESSORY_SLUG_TO_TYPE: Record<string, AccessoryProductType> = {
  cinturones: "Cinturones",
  sombreros: "Sombreros",
  carteras: "Carteras",
  "cuidado-del-cuero": "Cuidado del cuero",
}

export const ACCESSORY_TYPE_TO_SLUG: Record<AccessoryProductType, string> = {
  Cinturones: "cinturones",
  Sombreros: "sombreros",
  Carteras: "carteras",
  "Cuidado del cuero": "cuidado-del-cuero",
}

export const ACCESSORY_SLUGS = Object.keys(ACCESSORY_SLUG_TO_TYPE)

// === Estilo de bota (metacampo MULTI-VALOR shopify.boot-style) ===
//
// A diferencia de productType (un solo valor), una bota puede tener varios
// estilos: un botín puede ser también exótico. Mapeamos el handle del
// metaobjeto a la etiqueta canónica del filtro. `vaquera` y `vaquero` se
// unifican a "Vaqueras" (son el mismo estilo escrito distinto en el catálogo).
export const BOOT_STYLE_LABELS: Record<string, string> = {
  vaquera: "Vaqueras",
  vaquero: "Vaqueras",
  vaqueras: "Vaqueras",
  botines: "Botines",
  botin: "Botines",
  "botín": "Botines",
  exoticas: "Exóticas",
  exotica: "Exóticas",
  clasico: "Clásicas",
  clasica: "Clásicas",
  clasicas: "Clásicas",
  largas: "Largas",
  rancho: "Rancho",
}

// Valores basura de "Estilo de bota" que NO deben salir como filtro. No se
// pueden borrar desde el admin de Shopify, así que los omitimos en código.
export const BOOT_STYLE_IGNORE = new Set(["bota"])

/**
 * Etiqueta canónica para un handle de boot-style, o `null` si es un valor
 * ignorado (basura) que no debe aparecer como filtro. Los conocidos se unifican
 * (ver BOOT_STYLE_LABELS); los desconocidos NO ignorados se capitalizan (no
 * ocultamos estilos nuevos que el admin cargue en Shopify).
 */
export function bootStyleLabel(slug: string): string | null {
  if (BOOT_STYLE_IGNORE.has(slug)) return null
  return BOOT_STYLE_LABELS[slug] ?? slug.charAt(0).toUpperCase() + slug.slice(1)
}

export function isBoot(product: { productType?: string | null }): boolean {
  return BOOT_PRODUCT_TYPES.includes(
    (product.productType ?? "") as BootProductType
  )
}

export function isAccessory(product: { productType?: string | null }): boolean {
  return ACCESSORY_PRODUCT_TYPES.includes(
    (product.productType ?? "") as AccessoryProductType
  )
}

// Etiqueta categoría (para mostrar en UI) — slug url → label legible.
export function accessorySlugToLabel(slug: string): string | null {
  const t = ACCESSORY_SLUG_TO_TYPE[slug]
  return t ?? null
}
