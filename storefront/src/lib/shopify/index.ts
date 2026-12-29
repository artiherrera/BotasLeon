import { ofertaDe, type Oferta } from "@/lib/ofertas/datos"
import { eligeFuentes, type FuenteVideo, type VideoHero } from "@/lib/hero-video"
/**
 * Capa de acceso a datos sobre Shopify Storefront API.
 *
 * Estas funciones son las que llaman los componentes/server actions.
 * Encapsulan: query GraphQL + extracción del shape relevante (los
 * conectores de GraphQL devuelven todo en `.edges[].node` que es ruido).
 */

import { cache } from "react"
import { MARKET } from "@/lib/market"
import { shopifyFetch } from "./client"
import {
  GET_PRODUCTS_QUERY,
  GET_PRODUCT_BY_HANDLE_QUERY,
  GET_PRODUCTS_DETAIL_BY_QUERY,
  GET_COLLECTIONS_QUERY,
  GET_COLLECTION_BY_HANDLE_QUERY,
  GET_PRODUCTS_WITH_TAXONOMY_QUERY,
  GET_HERO_SLIDES_QUERY,
  GET_POPUP_QUERY,
  GET_BRANDS_QUERY,
  GET_CATEGORY_CARDS_QUERY,
  GET_STORE_PHOTOS_QUERY,
  SHOP_INFO_QUERY,
} from "./queries"
import {
  ACCESSORY_PRODUCT_TYPES,
  BOOT_PRODUCT_TYPES,
  CHAMARRA_PRODUCT_TYPE,
  COMBO_PRODUCT_TYPE,
  isAccessory,
  isBoot,
  isChamarra,
  isCombo,
} from "./taxonomy"
import type {
  Popup, Product, Collection, HeroSlide, Image, Brand, CategoryCard, PageInfo } from "./types"

// Logs de diagnóstico solo en dev. En producción (Amplify) ensucian los
// logs de build/runtime y computan trabajo inútil (ej. el droppedReport de
// getProductsByTaxonomy) que nadie lee. Los console.error de los catch sí
// se mantienen — esos importan en producción.
const DEBUG = process.env.NODE_ENV !== "production"

type Edge<T> = { edges: Array<{ node: T }> }
type Connection<T> = Edge<T> & { pageInfo: PageInfo }

// Versiones cacheadas por-request (React.cache): deduplican cuando la misma
// función se llama varias veces en un mismo render — PDP: page +
// generateMetadata; /marcas/[handle]: generateStaticParams + page +
// generateMetadata. Shopify usa POST, que Next NO memoiza, así que este cache
// es el que colapsa esas llamadas repetidas. (Las funciones *Impl están más
// abajo; los `function` se hoistean, así que referenciarlas aquí es válido.)
export const getProductByHandle = cache(getProductByHandleImpl)
export const getCollectionByHandle = cache(getCollectionByHandleImpl)
/**
 * NADIE LA LLAMA DESDE EL 2026-12-10, y se queda a propósito.
 *
 * Las marcas dejaron de enseñarse —se fueron el menú, /marcas, la fila de la
 * portada, el renglón de la tarjeta y el acordeón del taller— pero los
 * metaobjetos `brand` siguen vivos en Shopify, con sus logos y sus frases,
 * porque el dueño los quiere para dentro. Esto es lo único que sabe leerlos:
 * borrarlo obligaría a reescribirlo entero el día que se quieran enseñar otra
 * vez, y tenerlo parado no cuesta nada (es `cache`, así que sin llamadas no
 * hace ni una consulta).
 */
export const getBrands = cache(getBrandsImpl)

// === Judge.me parsing ===
//
// Shopify devuelve los metafields de Judge.me con shape `{ type, value }`.
// El tipo más común para `reviews.rating` es `rating` (Shopify nativo),
// cuyo `value` es JSON serializado: `{"value":"4.3","scale_min":"1.0","scale_max":"5.0"}`.
// `reviews.rating_count` es `number_integer` y `value` es string "125".
//
// La función parsea de forma defensiva — si el JSON no se puede parsear
// (porque Judge.me cambió el formato, o el metafield no existe), regresa
// null y el frontend muestra "Sin reseñas aún".
type RawMetafield = { type: string | null; value: string | null } | null

type JudgemeMetafields = {
  reviewsRating?: RawMetafield
  reviewsRatingCount?: RawMetafield
}

function parseJudgemeRating(mf: RawMetafield): number | null {
  if (!mf?.value) return null
  try {
    // type "rating" → JSON con { value, scale_min, scale_max }
    if (mf.type === "rating") {
      const parsed = JSON.parse(mf.value) as { value?: string | number }
      const n = typeof parsed.value === "string" ? parseFloat(parsed.value) : Number(parsed.value)
      return Number.isFinite(n) && n > 0 ? n : null
    }
    // Fallback: string plano "4.5"
    const n = parseFloat(mf.value)
    return Number.isFinite(n) && n > 0 ? n : null
  } catch {
    return null
  }
}

function parseJudgemeCount(mf: RawMetafield): number | null {
  if (!mf?.value) return null
  try {
    const n = parseInt(mf.value, 10)
    return Number.isFinite(n) && n >= 0 ? n : null
  } catch {
    return null
  }
}

/**
 * Normaliza un producto recién salido de Shopify: aplana las conexiones,
 * traduce los metacampos de Judge.me y —desde el 2026-11-10— le pega su OFERTA.
 *
 * La oferta se pega AQUÍ, en el único sitio por el que pasan todos los
 * productos del sitio, y no en cada página: hay tarjetas en la portada, en los
 * listados, en las marcas, en el buscador y en los recomendados,
 * y un precio que apareciera en unas y no en otras sería peor que no enseñarlo.
 * Si el interruptor está apagado, `ofertaDe` devuelve null y todo sigue como
 * antes sin tocar una línea más.
 */
function applyJudgeme<T extends JudgemeMetafields>(node: T): T & { images: Image[]; judgemeRating: number | null; judgemeReviewCount: number | null; oferta: Oferta | null } {
  // Aplana images.edges → Image[] si viene como conexión (fragment de tarjeta).
  // Si ya es arreglo (PDP, que aplana antes) o no viene, lo respeta.
  const raw = node as unknown as {
    images?: Image[] | { edges: { node: Image }[] }
    variants?: Product["variants"] | { edges: { node: Product["variants"][number] }[] }
  }
  const images: Image[] = Array.isArray(raw.images)
    ? raw.images
    : raw.images?.edges?.map((e) => e.node) ?? []
  // Mismo trato para variants: la tarjeta necesita la variante única para poder
  // agregar al carrito sin abrir la ficha, y sin aplanar llegaba como conexión
  // (product.variants[0] salía undefined y el botón no se pintaba).
  const variants: Product["variants"] = Array.isArray(raw.variants)
    ? raw.variants
    : raw.variants?.edges?.map((e) => e.node) ?? []
  const handle = (node as unknown as { handle?: string }).handle
  return {
    ...node,
    images,
    variants,
    judgemeRating: parseJudgemeRating(node.reviewsRating ?? null),
    judgemeReviewCount: parseJudgemeCount(node.reviewsRatingCount ?? null),
    oferta: handle ? ofertaDe(handle) : null,
  }
}

export type ProductSortKey =
  | "TITLE"
  | "PRICE"
  | "BEST_SELLING"
  | "CREATED_AT"
  | "UPDATED_AT"
  | "RELEVANCE"

// === Productos ===

// Cursor pagination — devuelve el batch + pageInfo para que el caller
// pueda hacer "Cargar más" pasando endCursor como `after`. Los callers
// que solo necesitan el array destructuran `{ products }`.
export async function getProducts(opts?: {
  first?: number
  after?: string | null
  query?: string
  sortKey?: ProductSortKey
  reverse?: boolean
}): Promise<{ products: Product[]; pageInfo: PageInfo }> {
  type Resp = { products: Connection<Product & JudgemeMetafields> }
  const data = await shopifyFetch<Resp>(
    GET_PRODUCTS_QUERY,
    {
      first: opts?.first ?? 24,
      after: opts?.after ?? null,
      query: opts?.query,
      sortKey: opts?.sortKey ?? "BEST_SELLING",
      reverse: opts?.reverse ?? false,
    },
    { tags: ["products"] }
  )
  return {
    products: data.products.edges.map((e) => applyJudgeme(e.node)),
    pageInfo: data.products.pageInfo,
  }
}

async function getProductByHandleImpl(handle: string): Promise<Product | null> {
  type Resp = {
    product:
      | (Omit<Product, "images" | "variants"> & {
          images: Edge<Product["images"][number]>
          variants: Edge<Product["variants"][number]>
        } & JudgemeMetafields)
      | null
  }
  try {
    const data = await shopifyFetch<Resp>(
      GET_PRODUCT_BY_HANDLE_QUERY,
      { handle },
      { tags: [`product-${handle}`] }
    )
    if (!data.product) return null
    const p = data.product
    return applyJudgeme({
      ...p,
      images: p.images.edges.map((e) => e.node),
      variants: p.variants.edges.map((e) => e.node),
    })
  } catch (e) {
    // Igual que getCollectionByHandle: un fallo transitorio de Shopify
    // devuelve null (→ el PDP dispara notFound()) en vez de tirar la página.
    console.error(`[getProductByHandle] handle=${handle}:`, e instanceof Error ? e.message : e)
    return null
  }
}

/**
 * Los productos de una etiqueta, con su ficha completa.
 *
 * Es lo que comen las opciones de compra de la ficha (ver OpcionesCompra): quién
 * entra lo decide el dueño etiquetando en Shopify, y aquí llegan con TODAS sus
 * variantes, que es lo que hace falta para agregar la talla correcta sin abrir
 * la ficha de la pieza.
 *
 * Un fallo de Shopify devuelve lista vacía: la promoción no se anuncia, pero la
 * ficha se pinta igual.
 */
export async function getProductsByTag(tag: string, first = 12): Promise<Product[]> {
  type Resp = {
    products: Edge<
      Omit<Product, "images" | "variants"> & {
        images: Edge<Product["images"][number]>
        variants: Edge<Product["variants"][number]>
      } & JudgemeMetafields
    >
  }
  try {
    const data = await shopifyFetch<Resp>(
      GET_PRODUCTS_DETAIL_BY_QUERY,
      { first, query: `tag:${tag}` },
      { tags: ["products"] }
    )
    return data.products.edges.map((e) =>
      applyJudgeme({
        ...e.node,
        images: e.node.images.edges.map((i) => i.node),
        variants: e.node.variants.edges.map((v) => v.node),
      })
    )
  } catch (e) {
    console.error(`[getProductsByTag] tag=${tag}:`, e instanceof Error ? e.message : e)
    return []
  }
}

// === Collections ===

export async function getCollections(first = 20): Promise<Collection[]> {
  type Resp = { collections: Edge<Collection> }
  const data = await shopifyFetch<Resp>(
    GET_COLLECTIONS_QUERY,
    { first },
    { tags: ["collections"] }
  )
  return data.collections.edges.map((e) => e.node)
}

export type CollectionWithProducts = Collection & {
  products: Product[]
}

// Devuelve la colección con sus productos, o null si la colección no
// existe en Shopify. El caller decide qué mostrar (lista de productos
// si hay, empty state con instrucciones si no).
async function getCollectionByHandleImpl(
  handle: string,
  first = 48
): Promise<CollectionWithProducts | null> {
  type Resp = {
    collection: (Omit<Collection, never> & {
      products: Edge<Product>
    }) | null
  }
  try {
    const data = await shopifyFetch<Resp>(
      GET_COLLECTION_BY_HANDLE_QUERY,
      { handle, first },
      { tags: [`collection-${handle}`] }
    )
    if (!data.collection) return null
    return {
      ...data.collection,
      products: data.collection.products.edges.map((e) => applyJudgeme(e.node as Product & JudgemeMetafields)),
    }
  } catch (e) {
    console.error(`[getCollectionByHandle] handle=${handle}:`, e instanceof Error ? e.message : e)
    return null
  }
}

// === Brands (Metaobjects) ===

async function getBrandsImpl(): Promise<Brand[]> {
  type RawNode = {
    id: string
    handle: string
    fields: Array<{
      key: string
      value: string | null
      reference: { image: Image | null } | null
    }>
  }
  type Resp = { metaobjects: Edge<RawNode> | null }
  let data: Resp
  try {
    data = await shopifyFetch<Resp>(
      GET_BRANDS_QUERY,
      undefined,
      { revalidate: 60 }
    )
  } catch (e) {
    console.error("[getBrands] fetch error:", e instanceof Error ? e.message : e)
    return []
  }

  const nodes = data.metaobjects?.edges?.map((e) => e.node) ?? []
  if (DEBUG) console.log(`[getBrands] nodes recibidos: ${nodes.length}`)

  const brands = nodes.map((node, idx) => {
    const fieldMap = new Map(node.fields.map((f) => [f.key, f] as const))
    const get = (key: string) => fieldMap.get(key)?.value ?? ""
    // Tolera guion bajo O medio en la clave (Shopify a veces autogenera
    // "accent-color" en vez de "accent_color"), así el admin no queda atorado
    // por el separador exacto.
    const getAny = (...keys: string[]) => {
      for (const k of keys) {
        const v = fieldMap.get(k)?.value
        if (v) return v
      }
      return ""
    }
    const logo = fieldMap.get("logo")?.reference?.image ?? null

    const brand: Brand = {
      id: node.id,
      handle: node.handle,
      name: get("name"),
      tagline: get("tagline"),
      logo,
      accentColor: getAny("accent_color", "accent-color") || null,
      bgColor: getAny("bg_color", "bg-color", "background_color", "background-color") || null,
      titleFont: getAny("title_font", "title-font") || null,
    }
    return { brand, sortOrder: Number(get("sort_order")) || idx, active: get("is_active") !== "false" }
  })

  return brands
    .filter((b) => b.active && b.brand.name)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((b) => b.brand)
}

// Productos de una marca específica — filtramos por vendor.
// Vendor con espacios o caracteres especiales necesita escape;
// quoting siempre es seguro.
export async function getProductsByVendor(
  vendor: string,
  first = 48
): Promise<Product[]> {
  const escaped = vendor.replace(/"/g, '\\"')
  // CREATED_AT + reverse = más nuevos primero. Evitamos el default BEST_SELLING,
  // que en una tienda sin ventas ordena mal (u omite del batch) los productos
  // recién subidos — el mismo problema que el home ya resolvió.
  const { products } = await getProducts({
    first,
    query: `vendor:"${escaped}"`,
    sortKey: "CREATED_AT",
    reverse: true,
  })
  return products
}

// === Products por taxonomy (gender, age-group) ===
//
// Filtra productos por el handle del metaobject referenciado en los
// metafields shopify.target-gender y shopify.age-group. Esto evita
// que el admin tenga que crear colecciones manuales para cada categoría.
//
// Handles esperados (Shopify localiza al idioma de la tienda):
//   target-gender: "femenino", "masculino", "unisex"
//   age-group: "adultos", "ninos" (o "kids" según idioma)
//
// Bota vs accesorio: por default `onlyBoots: true`. Las rutas de género
// (/hombre, /mujer, /nino) son catálogos de botas — un cinturón con
// "Sexo objetivo: Masculino" NO debe contaminar /hombre. Para incluir
// accesorios (ej. página /outlet futura que mezcle todo), pasar
// onlyBoots: false.

type TaxonomyKey = "gender" | "age"

export async function getProductsByTaxonomy(
  key: TaxonomyKey,
  handle: string,
  // Bajamos y LUEGO filtramos por género en JS, así que este `first` debe
  // cubrir TODO el catálogo o se pierden productos que quedan al fondo del
  // orden (ej. marcas nuevas con pocas ventas en sortKey BEST_SELLING). 250
  // es el máximo por página de la Storefront API. Si el catálogo supera 250,
  // hay que paginar (como generateStaticParams).
  first = 250,
  options?: { onlyBoots?: boolean; sortKey?: ProductSortKey; conChamarras?: boolean }
): Promise<Product[]> {
  const onlyBoots = options?.onlyBoots ?? true
  /* SOLO /hombre LAS PIDE. Es la única rejilla de género que mezcla calzado y
     ropa, y se pide a mano para que una chamarra no se cuele en /mujer, en
     /nino ni en "Lo más nuevo" por el camino de en medio. */
  const conChamarras = options?.conChamarras ?? false
  // Default BEST_SELLING para mantener compatibilidad con /hombre y /mujer
  // (catálogo general — donde tiene sentido lo más vendido). Home pasa
  // CREATED_AT explícitamente para sus tabs "Lo más nuevo".
  const sortKey = options?.sortKey ?? "BEST_SELLING"
  // Solo invertir cuando es CREATED_AT/UPDATED_AT — para que "más nuevos
  // primero" funcione. BEST_SELLING ya viene rankeado más-a-menos por API.
  const reverse = sortKey === "CREATED_AT" || sortKey === "UPDATED_AT"

  type ProductWithTaxonomy = Product & JudgemeMetafields & {
    gender?: { references?: { edges: Array<{ node: { handle: string } }> } } | null
    age?: { references?: { edges: Array<{ node: { handle: string } }> } } | null
  }
  type Resp = { products: Edge<ProductWithTaxonomy> }

  let data: Resp
  try {
    data = await shopifyFetch<Resp>(
      GET_PRODUCTS_WITH_TAXONOMY_QUERY,
      { first, sortKey, reverse },
      { tags: ["products"] }
    )
  } catch (e) {
    console.error("[getProductsByTaxonomy] fetch error:", e instanceof Error ? e.message : e)
    return []
  }

  const all = data.products.edges.map((e) => applyJudgeme(e.node))

  // Log de auditoría para ver qué productos perdemos por filtros — útil
  // para debuguear "¿por qué no aparece mi bota en /mujer?" desde Amplify
  // build logs.
  const filtered = all.filter((p) => {
    const refs = p[key]?.references?.edges ?? []
    const matchesTaxonomy = refs.some((r) => r.node.handle === handle)
    if (!matchesTaxonomy) return false
    if (onlyBoots && !isBoot(p) && !(conChamarras && isChamarra(p))) return false
    return true
  })

  if (DEBUG && all.length > 0 && filtered.length < all.length) {
    const dropped = all.filter((p) => !filtered.includes(p))
    const droppedReport = dropped.map((p) => {
      const refs = p[key]?.references?.edges ?? []
      const taxonomyHandles = refs.map((r) => r.node.handle).join(",") || "(empty)"
      return `${p.handle} [type=${p.productType || "(empty)"}, ${key}=${taxonomyHandles}]`
    })
    console.log(
      `[getProductsByTaxonomy] key=${key}/${handle} onlyBoots=${onlyBoots} kept=${filtered.length} dropped=${dropped.length}`
    )
    if (dropped.length > 0) {
      console.log("[getProductsByTaxonomy] dropped:", droppedReport.join(" | "))
    }
  }

  return filtered
}

// === Por estilo de bota, sin mirar el sexo ===
//
// Las botas cuyo shopify.boot-style incluye `styleHandle` (ej. "exoticas"),
// de cualquier género. getProductsByTaxonomy filtra por sexo o edad; esto
// filtra por estilo y es INDIFERENTE al sexo a propósito: la portada quiere
// "Botas Exóticas" a secas, y si mañana hay exóticas de mujer entran solas.
// Mismo patrón: se baja el catálogo entero (250 es el tope de la API y el
// catálogo tiene ~107) y se filtra en JS. Medido el 2026-09-16: 23 exóticas
// en los dos mercados.
export async function getProductsByStyle(
  styleHandle: string,
  options?: { sortKey?: ProductSortKey }
): Promise<Product[]> {
  let all: Product[]
  try {
    all = (await getProducts({ first: 250, sortKey: options?.sortKey ?? "BEST_SELLING" })).products
  } catch (e) {
    console.error("[getProductsByStyle] fetch error:", e instanceof Error ? e.message : e)
    return []
  }
  return all.filter(
    (p) =>
      isBoot(p) &&
      (p.bootStyle?.references?.edges ?? []).some((r) => r.node.handle === styleHandle)
  )
}

// === Accesorios ===
//
// Devuelve productos cuyo `productType` está en ACCESSORY_PRODUCT_TYPES.
// Si se pasa `productType`, filtra a esa sub-categoría exacta (Cinturones,
// Sombreros, etc.). Sin productType regresa todos los accesorios — usado
// por /accesorios (listing general) y AccessoriesShowcase (home).
//
// Implementación: el query de Shopify Storefront acepta `product_type:X`
// pero requiere el valor EXACTO incluyendo acentos. Para evitar problemas
// con tilde de "Clásicas" en otros contextos, hacemos un fetch ancho y
// filtramos en JS — más simple y consistente con getProductsByTaxonomy.
export async function getAccessories(
  productType?: string,
  first = 100
): Promise<Product[]> {
  const { products: all } = await getProducts({ first, sortKey: "BEST_SELLING" })
  return all.filter((p) => {
    if (productType) return p.productType === productType
    return isAccessory(p)
  })
}

// === Combos (bota + cinturón en un solo producto) ===

/**
 * LA CONSULTA VA AL SERVIDOR, no se filtra en JS.
 *
 * `getAccessories` hace lo contrario —trae ciento y filtra aquí— y su
 * comentario explica por qué: `product_type:` exige el valor EXACTO con sus
 * acentos, y "Clásicas" se presta a fallar. "Combos" no tiene acentos, así que
 * aquí sí se puede pedir a Shopify solo lo que hace falta: quince productos en
 * vez de ciento. Comprobado contra la Storefront API el 2026-12-07 —quince de
 * quince en contexto MX— junto con su negación, `-product_type:Combos`, que es
 * la que usa /products para dejarlos fuera.
 */
export async function getCombos(first = 60): Promise<Product[]> {
  const { products } = await getProducts({
    first,
    query: `product_type:${COMBO_PRODUCT_TYPE}`,
    // Lo más nuevo primero, igual que /products: el dueño sube los combos por
    // tandas y la última es la que anuncia.
    sortKey: "CREATED_AT",
    reverse: true,
  })
  // Cinturón de seguridad: si algún día el filtro del servidor cambia de
  // comportamiento, que no se cuele una bota en la sección de combos.
  return products.filter(isCombo)
}

/**
 * ¿Este mercado vende combos?
 *
 * Es lo que decide si la pestaña COMBOS se pinta en el menú y si /combos
 * existe. Se pregunta a Shopify en vez de mirar el mercado porque los combos
 * hoy solo están en el catálogo mexicano, pero eso es un dato del panel, no
 * una ley: el día que el dueño los sume al mercado en dólares, botasleon.com
 * los enseña sin que nadie toque el código. Y al revés: si los despublica, la
 * pestaña se va sola en el siguiente despliegue y no deja un enlace a una
 * página vacía.
 *
 * Pide UNO solo, que es todo lo que hace falta para contestar sí o no. Si
 * Shopify falla contesta `false`: vale más un menú sin pestaña que una pestaña
 * que lleve a un hueco.
 */
export async function hayCombos(): Promise<boolean> {
  try {
    const combos = await getCombos(1)
    return combos.length > 0
  } catch (e) {
    console.error("[hayCombos]", e instanceof Error ? e.message : e)
    return false
  }
}

/**
 * LAS CHAMARRAS DE ESTE MERCADO. Mismo patrón que `getCombos`.
 *
 * Son ropa, no calzado: no entran en "Lo más nuevo" ni en /mujer, y para
 * /hombre se piden explícitamente (ver `conChamarras`). Esta función existe
 * para las dos superficies que las enseñan solas: el bloque de la portada y
 * la comprobación de si hay que pintar el enlace del menú.
 */
export async function getChamarras(first = 24): Promise<Product[]> {
  const { products } = await getProducts({
    first,
    query: `product_type:${CHAMARRA_PRODUCT_TYPE}`,
    sortKey: "CREATED_AT",
    reverse: true,
  })
  // Cinturón de seguridad, igual que en combos: que un cambio del filtro del
  // servidor no cuele una bota aquí.
  return products.filter(isChamarra)
}

/**
 * ¿Este mercado vende chamarras?
 *
 * Decide si el enlace del menú y el bloque de la portada se pintan. Se
 * pregunta a Shopify y no se da por hecho: el dueño pidió que enlace, filtro
 * y bloque aparezcan SOLO si hay chamarras en ese mercado, y eso cambia sin
 * tocar código en cuanto publique o despublique las cinco.
 */
export async function hayChamarras(): Promise<boolean> {
  try {
    return (await getChamarras(1)).length > 0
  } catch (e) {
    console.error("[hayChamarras]", e instanceof Error ? e.message : e)
    return false
  }
}

/**
 * EL COMBO DE LA SEMANA, elegido desde Shopify y no desde el código.
 *
 * Sale del producto que lleve la etiqueta `combo-semana`. Se le pone a uno,
 * se le quita al anterior, y el sitio lo recoge en el siguiente refresco: es
 * la misma regla que los descuentos —manda Shopify, no un `const`—, y por
 * eso el dueño ya no tiene que pedir un despliegue para cambiarlo.
 *
 * Sin ninguno etiquetado devuelve null y el bloque no se pinta. Esa es la
 * forma de quitarlo: quitar la etiqueta.
 *
 * Si hay varios etiquetados se toma el primero; es un descuido del admin, no
 * un caso que valga la pena modelar.
 */
export async function getComboDeLaSemana(): Promise<Product | null> {
  try {
    const { products } = await getProducts({ first: 1, query: "tag:combo-semana" })
    return products[0] ?? null
  } catch (e) {
    console.error("[comboSemana]", e instanceof Error ? e.message : e)
    return null
  }
}

// Re-export para callers que solo necesitan las constantes (ej. rutas).
export {
  ACCESSORY_PRODUCT_TYPES,
  BOOT_PRODUCT_TYPES,
  COMBO_PRODUCT_TYPE,
  isAccessory,
  isBoot,
  isChamarra,
  isCombo,
}

// === Hero slides (Metaobjects) ===

// Lista cíclica de gradients de fallback — se asigna por índice cuando
// el slide no trae imagen, para que la home no quede en blanco mientras
// el admin sube los assets.
const HERO_FALLBACK_GRADIENTS = [
  "bg-gradient-to-br from-leather via-leather-light to-leather-dark",
  "bg-gradient-to-br from-terracotta-dark via-terracotta to-leather",
  "bg-gradient-to-br from-cognac via-gold to-leather-light",
]

// Convierte el valor del field "link_url" en un href usable por Next <Link>.
// Shopify maneja dos tipos:
//   - "Enlace" (Link): guarda como JSON `{"text":"...","url":"..."}` con URL absoluta
//   - "URL" o "Single line text": string plano
// Además, si la URL es absoluta apuntando a nuestro dominio, extraemos solo
// el pathname — así cuando movamos a custom domain las entries no se rompen.
function parseHrefFromLinkField(value: string): string {
  if (!value) return ""
  let urlString = value
  try {
    const parsed = JSON.parse(value)
    if (parsed && typeof parsed.url === "string") urlString = parsed.url
  } catch {
    // value es string plano, no JSON
  }
  try {
    const u = new URL(urlString)
    return u.pathname + u.search + u.hash
  } catch {
    // urlString ya es path relativo (sin protocolo)
    return urlString
  }
}

type MetaobjectField = {
  key: string
  value: string | null
  // Todo opcional porque cada query pide lo suyo: la del hero pide además los
  // campos de Video (ver GET_HERO_SLIDES_QUERY) y las demás solo la imagen.
  reference:
    | {
        image?: Image | null
        alt?: string | null
        previewImage?: Image | null
        sources?: FuenteVideo[] | null
      }
    | null
  // Campos de LISTA (ej. lista de imágenes en store_photo). Opcional: las
  // queries que no lo piden lo dejan undefined.
  references?: { edges: Array<{ node: { image: Image | null } | null }> } | null
}

type MetaobjectNode = {
  id: string
  handle: string
  fields: MetaobjectField[]
}

export async function getHeroSlides(): Promise<HeroSlide[]> {
  type Resp = { metaobjects: Edge<MetaobjectNode> | null }
  // Revalida cada 60s — suficiente para que cambios en admin lleguen
  // pronto sin tirar full no-store (que vuelve la home dinámica).
  let data: Resp
  try {
    data = await shopifyFetch<Resp>(
      GET_HERO_SLIDES_QUERY,
      undefined,
      { revalidate: 60 }
    )
  } catch (e) {
    // Logging visible en Amplify build logs para diagnóstico.
    console.error("[getHeroSlides] fetch error:", e instanceof Error ? e.message : e)
    return []
  }

  const nodes = data.metaobjects?.edges?.map((e) => e.node) ?? []
  if (DEBUG) console.log(`[getHeroSlides] nodes recibidos: ${nodes.length}`)

  const slides = nodes.map((node, idx) => {
    const fieldMap = new Map(node.fields.map((f) => [f.key, f] as const))
    const get = (key: string) => fieldMap.get(key)?.value ?? ""

    // EL MISMO CAMPO SIRVE PARA FOTO Y PARA VIDEO: `image` es file_reference
    // en el admin. Si el archivo elegido es un video, llega `sources` y no
    // `image`; el poster lo genera Shopify solo (previewImage).
    const ref = fieldMap.get("image")?.reference ?? null
    const image = ref?.image ?? null
    const fuentes = ref?.sources?.length ? eligeFuentes(ref.sources) : null
    const video: VideoHero | null = fuentes
      ? { ...fuentes, poster: ref?.previewImage ?? null, alt: ref?.alt ?? "" }
      : null

    const slide: HeroSlide = {
      id: node.id,
      handle: node.handle,
      eyebrow: get("eyebrow"),
      title: get("title"),
      href: parseHrefFromLinkField(get("link_url")) || "/products",
      image,
      video,
      bgClass: HERO_FALLBACK_GRADIENTS[idx % HERO_FALLBACK_GRADIENTS.length],
    }

    return { slide, sortOrder: Number(get("sort_order")) || idx, active: get("is_active") !== "false" }
  })

  return slides
    .filter((s) => s.active && s.slide.title) // saltar slides incompletos o desactivados
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((s) => s.slide)
}

// === Category cards (Metaobjects) ===

// Cards del home (Hombre/Mujer/Niños). Si Shopify no devuelve nada o
// falla, el componente cae al hardcode con gradients — el home nunca
// se rompe mientras el admin configura el metaobject.
export async function getCategoryCards(): Promise<CategoryCard[]> {
  type Resp = { metaobjects: Edge<MetaobjectNode> | null }
  let data: Resp
  try {
    data = await shopifyFetch<Resp>(
      GET_CATEGORY_CARDS_QUERY,
      undefined,
      { revalidate: 60 }
    )
  } catch (e) {
    console.error("[getCategoryCards] fetch error:", e instanceof Error ? e.message : e)
    return []
  }

  const nodes = data.metaobjects?.edges?.map((e) => e.node) ?? []
  if (DEBUG) console.log(`[getCategoryCards] nodes recibidos: ${nodes.length}`)

  const cards = nodes.map((node, idx) => {
    const fieldMap = new Map(node.fields.map((f) => [f.key, f] as const))
    const get = (key: string) => fieldMap.get(key)?.value ?? ""
    const rawImage = fieldMap.get("image")?.reference?.image ?? null

    // Coerción: Image.width/height son nullable en el schema general;
    // para next/image necesitamos números. Si Shopify reporta null
    // (raro pero posible para SVG sin dimensions), usamos un fallback
    // proporcional al aspect-[4/5] del card (800×1000).
    const image: CategoryCard["image"] = rawImage
      ? {
          url: rawImage.url,
          altText: rawImage.altText,
          width: rawImage.width ?? 800,
          height: rawImage.height ?? 1000,
        }
      : null

    const card: CategoryCard = {
      handle: node.handle,
      image,
      eyebrow: get("eyebrow"),
      title: get("title"),
      description: get("description"),
      href: parseHrefFromLinkField(get("link_url")) || "#",
      sortOrder: Number(get("sort_order")) || idx,
      isActive: get("is_active") !== "false",
    }
    return card
  })

  return cards
    .filter((c) => c.isActive && c.title)
    .sort((a, b) => a.sortOrder - b.sortOrder)
}

// Fotos de la tienda física (metaobjeto "store_photo"). Toma la primera imagen
// de cada entrada — robusto al nombre del campo que use el admin — y ordena por
// sort_order si existe. Vacío si no hay entradas → la galería se auto-oculta.
export type StorePhoto = { handle: string; image: Image; sortOrder: number }

export async function getStorePhotos(): Promise<StorePhoto[]> {
  type Resp = { metaobjects: Edge<MetaobjectNode> | null }
  let data: Resp
  try {
    data = await shopifyFetch<Resp>(GET_STORE_PHOTOS_QUERY, undefined, {
      revalidate: 60,
    })
  } catch (e) {
    console.error("[getStorePhotos] fetch error:", e instanceof Error ? e.message : e)
    return []
  }

  const nodes = data.metaobjects?.edges?.map((e) => e.node) ?? []

  // Aplana TODAS las imágenes: soporta campo LISTA (varias imágenes en una
  // entrada, vía `references`) y campo single (una imagen, vía `reference`),
  // así como varias entradas. Cada imagen es una foto de la galería.
  const photos: StorePhoto[] = []
  nodes.forEach((node, entryIdx) => {
    const fieldMap = new Map(node.fields.map((f) => [f.key, f] as const))
    const base = Number(fieldMap.get("sort_order")?.value) || entryIdx

    const imgs: Image[] = []
    for (const f of node.fields) {
      if (f.reference?.image) imgs.push(f.reference.image)
      for (const edge of f.references?.edges ?? []) {
        if (edge.node?.image) imgs.push(edge.node.image)
      }
    }

    imgs.forEach((raw, i) => {
      photos.push({
        handle: `${node.handle}-${i}`,
        image: {
          url: raw.url,
          altText: raw.altText,
          width: raw.width ?? 1200,
          height: raw.height ?? 900,
        },
        // base*100 mantiene el orden entre entradas y, dentro de una lista,
        // respeta el orden en que se subieron las imágenes.
        sortOrder: base * 100 + i,
      })
    })
  })

  return photos.sort((a, b) => a.sortOrder - b.sortOrder)
}

// === Health check ===

export async function getShopInfo() {
  type Resp = {
    shop: {
      name: string
      primaryDomain: { url: string }
      paymentSettings: {
        currencyCode: string
        supportedDigitalWallets: string[]
      }
    }
  }
  const data = await shopifyFetch<Resp>(SHOP_INFO_QUERY, undefined, {
    cache: "no-store",
  })
  return data.shop
}

// === Ventana emergente (Metaobject `popup`) ===

/**
 * La ventana emergente que el dueño edita desde Shopify.
 *
 * Devuelve null cuando no hay ninguna activa, cuando el metaobjeto todavía no
 * existe en el admin o cuando Shopify falla: la ventana es un extra y jamás
 * debe impedir que la tienda cargue.
 *
 * El filtro por MERCADO se hace aquí y no en la consulta porque la Storefront
 * API no sabe filtrar metaobjetos por el valor de un campo. Importa: una promo
 * en pesos anunciada en el sitio en dólares es una promesa falsa.
 */
export async function getPopup(): Promise<Popup | null> {
  type Resp = { metaobjects: Edge<MetaobjectNode> | null }
  let data: Resp
  try {
    data = await shopifyFetch<Resp>(GET_POPUP_QUERY, undefined, { revalidate: 60 })
  } catch (e) {
    // Lo más probable la primera vez: el metaobjeto `popup` aún no existe en
    // el admin y Shopify contesta con error. No es un fallo del sitio.
    if (DEBUG) console.error("[getPopup]", e instanceof Error ? e.message : e)
    return null
  }

  const nodes = data.metaobjects?.edges?.map((e) => e.node) ?? []
  const mercadoActual = MARKET.toLowerCase()

  for (const node of nodes) {
    const campos = new Map(node.fields.map((f) => [f.key, f] as const))
    const get = (k: string) => (campos.get(k)?.value ?? "").trim()

    // Por omisión está activa: si el dueño creó la entrada, es porque la quiere.
    if (get("is_active") === "false") continue

    const mercado = (get("mercado") || "todos").toLowerCase()
    if (mercado !== "todos" && mercado !== mercadoActual) continue

    // Sin título ni imagen no hay nada que enseñar.
    const image = campos.get("image")?.reference?.image ?? null
    const title = get("title")
    if (!title && !image) continue

    return {
      id: node.id,
      handle: node.handle,
      eyebrow: get("eyebrow"),
      title,
      message: get("message"),
      ctaLabel: get("cta_label"),
      // El campo de URL de Shopify guarda un enlace absoluto; parseHrefFromLinkField
      // lo deja en ruta relativa para que LocalizedLink le ponga el idioma.
      ctaHref: parseHrefFromLinkField(get("cta_url")),
      image,
      discountCode: get("discount_code").toUpperCase(),
      mercado,
    }
  }

  return null
}
