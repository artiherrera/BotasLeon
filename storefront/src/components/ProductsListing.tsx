"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ProductCard } from "./ProductCard"
import { IconoHorma, tieneIconoHorma } from "./IconoHorma"
import { PrintSelectionButton } from "./PrintSelectionButton"
import { EmptyProductsState } from "./EmptyState"
import { loadMoreProducts } from "@/lib/search/client"
import type { Product, PageInfo } from "@/lib/shopify/types"
import { useMarcarCajonAbierto } from "@/lib/cajones"
import { useFocusTrap } from "@/lib/useFocusTrap"
import { lookupColor } from "@/lib/pdp/colorLut"
import { bootStyleLabel } from "@/lib/shopify/taxonomy"
import { useT, useLocale } from "@/lib/i18n/context"
import { facetLabel } from "@/lib/facets-i18n"
import { extractTaxonomyValues, primerHandle } from "@/lib/shopify/facets"
import { etiquetaTallaFiltro } from "@/lib/sizes"

/**
 * ProductsListing — grid con sidebar de filtros (estilo Amazon).
 *
 * Filtros disponibles ahora (todos client-side a partir del fragment
 * PRODUCT_CARD_FRAGMENT que ya tenemos):
 *  - Marca (vendor)
 *  - Talla (de Product.options "Talla del calzado")
 *  - Estilo (Product.productType: Vaqueras, Clásicas, etc.)
 *  - Disponibilidad (en stock vs. todos)
 *
 * Filtros que faltan y vienen en próximas iteraciones cuando agreguemos
 * los metafields al fragment:
 *  - Color, Material (cuero / avestruz / cocodrilo / etc.)
 *  - Sexo objetivo (mejor manejado vía Collections automatizadas)
 *
 * Mobile: el sidebar se vuelve un botón "Filtros" que abre un drawer.
 */

type Props = {
  products: Product[]
  // Estilo pre-aplicado vía server-side (sub-rutas /hombre/vaqueras, etc.).
  // Tiene precedencia sobre ?estilo= legacy. Si está ausente, caemos al
  // query-string para no romper bookmarks viejos.
  initialStyle?: string
  // Cursor pagination — solo pasado desde /products. Cuando está presente
  // (y no hay filtros activos), renderizamos botón "Cargar más" que llama
  // a loadMoreProducts. Si las rutas /hombre, /mujer, /nino, /marcas/X
  // adoptan paginación en el futuro, pueden pasarlo también.
  initialPageInfo?: PageInfo
  /**
   * El filtro con el que el servidor pidió la PRIMERA página, para que
   * "Cargar más" pida las siguientes igual. Hoy solo lo usa /products, para
   * dejar los combos fuera del catálogo de botas; sin él, la tarjeta 49 en
   * adelante los devolvería.
   */
  consulta?: string
  // La unidad del conteo. Este MISMO componente lista cinturones en
  // /accesorios y sombreros en la página de una marca: ahí "pares" sería
  // mentira, y en un listado de botas "productos" no dice nada. Un combo
  // tampoco se cuenta en pares —lleva un par Y un cinturón—, así que tiene la
  // suya: "15 combos".
  unidad?: "pares" | "piezas" | "combos"
}

const SIZE_OPTION_NAMES = ["Talla", "Talla del calzado", "Size"]

/**
 * Las tallas de un producto, vengan de donde vengan.
 *
 * Solo dos productos del catálogo (los cintos) tienen la talla como opción de
 * variante; en los otros 101 la variante es "Default Title" y la talla vive en
 * el metacampo shopify.shoe-size. El filtro leía únicamente la opción, así que
 * marcar una talla no devolvía ni una bota: la lista de tallas del sidebar
 * salía de los dos cintos.
 */
function tallasDe(p: Product): string[] {
  const opt = (p.options ?? []).find((o) => SIZE_OPTION_NAMES.includes(o.name))
  const crudas =
    opt && opt.values.length > 0
      ? opt.values
      : extractTaxonomyValues(p.shoeSizes).map((v) => v.label)
  // Se etiquetan en la escala del mercado, y con eso se filtra: en el sitio en
  // dólares, "US 7"; en México, la mexicana. La conversión depende del sexo,
  // que viene del metacampo shopify.target-gender.
  const sexo = primerHandle(p.targetGender)
  return crudas.map((v) => etiquetaTallaFiltro(v, sexo, p.productType))
}

const normalize = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim()

type FilterState = {
  vendors: Set<string>
  sizes: Set<string>
  types: Set<string>
  colors: Set<string>
  materials: Set<string>
  hormas: Set<string>
  generos: Set<string>
  onlyAvailable: boolean
}

type FacetKey =
  | "vendors"
  | "sizes"
  | "types"
  | "colors"
  | "materials"
  | "hormas"
  | "generos"

/**
 * HOMBRE O MUJER, dentro del filtro. Lo pidió el dueño el 2026-11-03: "que el
 * filtro tenga, por favor, hombre y mujer".
 *
 * El dato ya estaba —shopify.target-gender, el mismo metacampo con el que se
 * convierte la talla mexicana a US y con el que la tarjeta rotula "Hombre"—,
 * pero no había manera de filtrar por él: en el catálogo completo, 110 botas
 * mezcladas, la única forma de ver solo las de mujer era salir del listado y
 * entrar por /mujer, perdiendo de paso el color, la horma y la talla ya
 * marcados.
 *
 * Medido hoy contra la Storefront API: 56 masculino, 49 femenino, un solo
 * valor por producto y ninguno con los dos. Los 5 sin dato son los cinturones,
 * así que marcar un sexo los deja fuera — que es lo correcto mientras Shopify
 * no diga de quién son: inventarlo sería meter cinto de hombre en un listado
 * de mujer.
 *
 * Solo se pinta cuando el listado MEZCLA (ver `facets.generos.length > 1`): en
 * /hombre y /mujer sobra, y en /accesorios no hay ni un producto con el dato.
 */
const GENERO_ETIQUETA: Record<string, string> = {
  masculino: "nav.men",
  femenino: "nav.women",
}

// Hombre y luego Mujer, el orden del menú del sitio — NO alfabético, que
// pondría "femenino" primero y dejaría el filtro en otro orden que la barra de
// navegación de arriba.
const ORDEN_GENERO = ["masculino", "femenino"]

/** Los handles de shopify.target-gender de un producto. Vacío en los cintos. */
function generosDe(p: Product): string[] {
  return (p.targetGender?.references?.edges ?? []).map((e) => e.node.handle)
}

/** El nombre de un sexo, traducido. Un handle nuevo en Shopify sale tal cual. */
function etiquetaGenero(handle: string, t: (k: string) => string): string {
  const clave = GENERO_ETIQUETA[handle]
  return clave ? t(clave) : handle.charAt(0).toUpperCase() + handle.slice(1)
}

// Un filtro activo, tal como se pinta en la fila de chips: la llave y el valor
// para poder quitarlo, y la etiqueta ya traducida para poder leerlo.
type Chip = { key: FacetKey | "stock"; value: string; label: string }

// Filtro (set) → nombre del parámetro en la URL. Así los filtros son
// compartibles: /mujer?marca=cabrera&horma=cuadrado&color=negro
const PARAM: Record<FacetKey, string> = {
  vendors: "marca",
  sizes: "talla",
  types: "estilo",
  colors: "color",
  materials: "material",
  hormas: "horma",
  generos: "genero",
}

// Lee un parámetro multi-valor (coma-separado) de la URL como Set.
function paramSet(sp: URLSearchParams | ReturnType<typeof useSearchParams>, key: string): Set<string> {
  const raw = sp.get(key) ?? ""
  return new Set(raw.split(",").map((s) => s.trim()).filter(Boolean))
}

// Estilos de una bota, como etiquetas canónicas deduplicadas. Lee el metacampo
// MULTI-VALOR shopify.boot-style (no productType), así que una bota puede caer
// en varios estilos a la vez (ej. ["Botines", "Exóticas"]). vaquera/vaquero se
// unifican a "Vaqueras" vía bootStyleLabel.
function styleLabelsOf(p: Product): string[] {
  const slugs = extractTaxonomyValues(p.bootStyle).map((v) => v.handle)
  const labels = slugs
    .map(bootStyleLabel)
    .filter((l): l is string => l !== null)
  return Array.from(new Set(labels))
}

// Luminancia perceptual (BT.601) para decidir el borde del swatch cuando el
// HEX viene directo de Shopify y no traemos el flag isLight del LUT. Los
// colores muy claros necesitan un ring visible sobre el fondo crema.
function isLightHex(hex: string): boolean {
  const h = hex.replace("#", "")
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h
  const r = parseInt(full.slice(0, 2), 16)
  const g = parseInt(full.slice(2, 4), 16)
  const b = parseInt(full.slice(4, 6), 16)
  if ([r, g, b].some(Number.isNaN)) return false
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.7
}

type SortKey =
  | "default"
  | "recientes"
  | "precio-asc"
  | "precio-desc"
  | "titulo"
  /** Mayor descuento primero. Solo se ofrece si hay algo con descuento. */
  | "descuento"

// Valores = LLAVES del diccionario i18n (se traducen con t() al render).
//
// "default" ES EL ORDEN DEL SERVIDOR, y el servidor ya ordena por fecha de
// alta: lo más nuevo primero. Por eso la etiqueta dice "Más recientes" y la
// opción suelta que decía lo mismo desapareció — eran dos entradas para el
// mismo orden.
//
// FUERA "MÁS VENDIDOS". Era el orden de arranque y no correspondía a ninguna
// realidad del negocio (lo dijo el dueño): Shopify ordena por ventas y en esta
// tienda casi no hay historial, así que el resultado es arbitrario y enterraba
// las botas recién subidas, que son justo las que se anuncian. Para traerlo de
// vuelta el día que las ventas signifiquen algo hace falta refrescar desde
// Shopify —no se puede reconstruir aquí con lo ya cargado—, así que ofrecerlo
// en el menú sin eso sería un botón que miente.
const SORT_LABELS: Partial<Record<SortKey, string>> = {
  default: "sort.newest",
  "precio-asc": "sort.priceAsc",
  "precio-desc": "sort.priceDesc",
  titulo: "sort.nameAz",
}

/**
 * "Mayor descuento" va aparte porque NO siempre existe: en una lista donde
 * ninguna bota tiene oferta —o con el interruptor apagado— sería una opción
 * que no cambia nada, y un control que no hace nada es peor que no estar.
 */
const ORDEN_DESCUENTO: SortKey = "descuento"

export function ProductsListing({
  products,
  initialStyle,
  initialPageInfo,
  unidad = "pares",
  consulta,
  ordenInicial = "default",
}: Props & { ordenInicial?: SortKey }) {
  const t = useT()
  const { locale } = useLocale()
  // Dos fuentes de "estilo activo":
  //   1. initialStyle (server-driven, vía sub-ruta /hombre/vaqueras).
  //   2. ?estilo= legacy en query string (bookmarks viejos, links externos).
  // Precedencia: initialStyle > ?estilo=. searchParams se mantiene como
  // fallback y para detectar cambios dentro del mismo segmento padre.
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  // Estado paginación — `allProducts` arranca con el batch SSG y crece
  // cuando el usuario hace "Cargar más". `pageInfo` controla si seguimos
  // mostrando el botón. Solo aplicable cuando viene initialPageInfo
  // (= la ruta /products lo pasa); las páginas que no paginan dejan ambos
  // estáticos.
  const [allProducts, setAllProducts] = useState<Product[]>(products)
  const [pageInfo, setPageInfo] = useState<PageInfo | undefined>(initialPageInfo)
  const [loadingMore, setLoadingMore] = useState(false)

  // Si el server re-renderiza con un batch fresco (revalidate 60s o
  // navegación cliente que vuelve a entrar), resetamos.
  useEffect(() => {
    setAllProducts(products)
    setPageInfo(initialPageInfo)
  }, [products, initialPageInfo])

  // Filtros DERIVADOS de la URL — fuente única de verdad, así son compartibles
  // (/mujer?horma=cuadrado&marca=cabrera) y no hay estado que se desincronice.
  // initialStyle (sub-ruta /hombre/vaqueras) fuerza el estilo sobre el query.
  const filters = useMemo<FilterState>(() => {
    /* EL ESTILO DE LA RUTA ES UN VALOR POR DEFECTO, NO UNA IMPOSICIÓN.
     *
     * Antes esto era `if (initialStyle) … else <leer ?estilo=>`: en
     * /hombre/botines la URL ni se miraba. El clic sí escribía
     * `?estilo=Exóticas` —la barra de direcciones cambiaba— pero el estado
     * derivado lo descartaba y volvía a poner el de la ruta, así que la
     * casilla no se marcaba y el listado no se movía. En /hombre, sin estilo
     * en la ruta, siempre funcionó: por eso parecía cosa de las exóticas.
     *
     * Ahora manda la URL en cuanto el parámetro EXISTE, aunque venga vacío.
     * Que exista vacío es lo que distingue "entré por /hombre/botines y no he
     * tocado nada" de "desmarqué botines y quiero verlas todas": sin esa
     * diferencia, al quitar el último estilo la ruta lo repondría y el filtro
     * se sentiría trabado. */
    const crudos: Set<string> = searchParams.has("estilo")
      ? paramSet(searchParams, "estilo")
      : initialStyle
        ? new Set([initialStyle])
        : new Set<string>()

    // El query guarda etiquetas ("Vaqueras"); los enlaces viejos y las rutas
    // guardan el slug ("vaqueras"). Se resuelven ambos contra las etiquetas
    // reales del catálogo, comparando sin acentos ni mayúsculas.
    let types: Set<string>
    if (crudos.size === 0) {
      types = new Set()
    } else {
      const allLabels = Array.from(new Set(products.flatMap(styleLabelsOf)))
      types = new Set(
        Array.from(crudos).map((r) => allLabels.find((l) => normalize(l) === normalize(r)) ?? r)
      )
    }
    return {
      vendors: paramSet(searchParams, "marca"),
      sizes: paramSet(searchParams, "talla"),
      types,
      colors: paramSet(searchParams, "color"),
      materials: paramSet(searchParams, "material"),
      hormas: paramSet(searchParams, "horma"),
      generos: paramSet(searchParams, "genero"),
      onlyAvailable: searchParams.get("stock") === "1",
    }
  }, [searchParams, initialStyle, products])

  // Escribe cambios de filtro en la URL (router.replace, sin recargar ni
  // scrollear). Como los filtros se DERIVAN de la URL, esto re-renderiza con el
  // nuevo estado — no hay setState de filtros.
  const updateParams = useCallback(
    (mutate: (p: URLSearchParams) => void) => {
      const params = new URLSearchParams(searchParams.toString())
      mutate(params)
      const qs = params.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    },
    [router, pathname, searchParams]
  )

  const [sortKey, setSortKey] = useState<SortKey>(ordenInicial)

  /** ¿Hay algo con descuento en esta lista? Decide si se ofrece ese orden. */
  const hayOfertas = useMemo(() => products.some((p) => p.oferta), [products])
  const [mobileOpen, setMobileOpen] = useState(false)
  // En mobile el <aside> es un drawer modal: atrapa el foco, cierra con ESC y
  // restaura el foco al botón "Filtros". En desktop mobileOpen es false, así
  // que el hook queda inactivo y el aside es un sidebar normal.
  const filtersRef = useFocusTrap<HTMLElement>(mobileOpen, () => setMobileOpen(false))

  /* EL CAJÓN DE FILTROS ES UN CAJÓN, y hasta hoy no se comportaba como tal.
     Le faltaban las dos cosas que el del carrito y el del menú sí hacen, y por
     eso en un teléfono "los filtros no funcionaban":

     1. No apartaba la barra de cookies. Medido en botasleon.mx el 2026-10-27,
        en un teléfono de 390×844 y en la PRIMERA visita: la barra se planta a
        661px y el botón "Ver 48" está a 780 — encima justo del único botón que
        aplica los filtros. Quien entra por primera vez desde el celular ve la
        lista y, donde debería tocar, está "Aceptar".

     2. No bloqueaba el desplazamiento de la página de atrás. El cajón mide
        2 480px de alto en una pantalla de 844: hay que arrastrarlo para llegar
        a casi todo. Sin bloquear el cuerpo, en iOS el arrastre se lo lleva la
        página de abajo y el cajón parece congelado. */
  useMarcarCajonAbierto(mobileOpen)
  useEffect(() => {
    if (!mobileOpen) return
    const antes = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = antes
    }
  }, [mobileOpen])

  // === Facetas — qué opciones mostrar en sidebar ===

  const facets = useMemo(() => {
    const vendors = new Set<string>()
    const sizes = new Set<string>()
    const types = new Set<string>()
    const generos = new Set<string>()
    // Mapas handle → {label, hex} para mostrar nombres legibles ("Negro" en vez
    // de "negro") y el swatch con el HEX nativo de Shopify cuando está.
    const colorMap = new Map<string, { label: string; hex: string | null }>()
    const materialMap = new Map<string, string>()
    const hormaMap = new Map<string, string>()

    for (const p of allProducts) {
      if (p.vendor) vendors.add(p.vendor)
      for (const label of styleLabelsOf(p)) types.add(label)
      for (const g of generosDe(p)) generos.add(g)
      for (const v of tallasDe(p)) sizes.add(v)

      for (const c of extractTaxonomyValues(p.color)) {
        colorMap.set(c.handle, { label: c.label, hex: c.hex })
      }
      for (const m of extractTaxonomyValues(p.material)) {
        materialMap.set(m.handle, m.label)
      }
      for (const h of extractTaxonomyValues(p.toeStyle)) {
        hormaMap.set(h.handle, h.label)
      }
    }
    // parseFloat("US 10") es NaN y caería a orden alfabético, que pone US 10
    // antes que US 6. Se extrae el número venga con prefijo o sin él.
    const numero = (s: string) => parseFloat((s.match(/[\d.]+/) ?? [""])[0])
    const sortNumeric = (a: string, b: string) => {
      const na = numero(a)
      const nb = numero(b)
      if (isNaN(na) || isNaN(nb)) return a.localeCompare(b)
      return na - nb
    }
    return {
      vendors: Array.from(vendors).sort(),
      sizes: Array.from(sizes).sort(sortNumeric),
      types: Array.from(types).sort(),
      colors: Array.from(colorMap.entries())
        .map(([handle, { label, hex }]) => ({ handle, label, hex }))
        .sort((a, b) => a.label.localeCompare(b.label)),
      materials: Array.from(materialMap.entries())
        .map(([handle, label]) => ({ handle, label }))
        .sort((a, b) => a.label.localeCompare(b.label)),
      hormas: Array.from(hormaMap.entries())
        .map(([handle, label]) => ({ handle, label }))
        .sort((a, b) => a.label.localeCompare(b.label)),
      generos: Array.from(generos).sort((a, b) => {
        const ia = ORDEN_GENERO.indexOf(a)
        const ib = ORDEN_GENERO.indexOf(b)
        // Lo que no esté en el orden conocido va al final, alfabético.
        if (ia === -1 && ib === -1) return a.localeCompare(b)
        if (ia === -1) return 1
        if (ib === -1) return -1
        return ia - ib
      }),
    }
  }, [allProducts])

  // === Productos filtrados ===

  const filtered = useMemo(() => {
    return allProducts.filter((p) => {
      if (filters.onlyAvailable && !p.availableForSale) return false

      if (filters.vendors.size > 0 && !filters.vendors.has(p.vendor)) return false

      // Sin el metacampo (los 5 cintos), un sexo marcado deja el producto
      // fuera: no se adivina de quién es.
      if (filters.generos.size > 0 && !generosDe(p).some((g) => filters.generos.has(g)))
        return false

      if (
        filters.types.size > 0 &&
        !styleLabelsOf(p).some((label) => filters.types.has(label))
      )
        return false

      if (filters.sizes.size > 0) {
        if (!tallasDe(p).some((v) => filters.sizes.has(v))) return false
      }

      if (filters.colors.size > 0) {
        const colors = extractTaxonomyValues(p.color)
        if (!colors.some((c) => filters.colors.has(c.handle))) return false
      }

      if (filters.materials.size > 0) {
        const materials = extractTaxonomyValues(p.material)
        if (!materials.some((m) => filters.materials.has(m.handle))) return false
      }

      if (filters.hormas.size > 0) {
        const hormas = extractTaxonomyValues(p.toeStyle)
        if (!hormas.some((h) => filters.hormas.has(h.handle))) return false
      }

      return true
    })
  }, [allProducts, filters])

  // Sort después de filtrar — default conserva el orden del server (CREATED_AT
  // invertido: lo más nuevo primero).
  // Hacemos copia para no mutar el array filtrado.
  const sorted = useMemo(() => {
    // LO AGOTADO, AL FINAL. Vale para cualquier orden: una bota que no se
    // puede comprar ocupando el primer renglón es una pantalla desperdiciada,
    // y en un catálogo de cinco por fila eso es toda la primera fila. El
    // orden de cada grupo se respeta —el sort de JS es estable—, así que
    // dentro de lo disponible siguen saliendo las más nuevas primero.
    const porExistencia = (lista: Product[]) =>
      [...lista].sort(
        (a, b) => Number(b.availableForSale !== false) - Number(a.availableForSale !== false)
      )

    if (sortKey === "default") return porExistencia(filtered)
    const arr = porExistencia(filtered)
    switch (sortKey) {
      case "recientes":
        return porExistencia(
          arr.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
        )
      case "precio-asc":
        return porExistencia(
          arr.sort(
            (a, b) =>
              parseFloat(a.priceRange.minVariantPrice.amount) -
              parseFloat(b.priceRange.minVariantPrice.amount)
          )
        )
      case "precio-desc":
        return porExistencia(
          arr.sort(
            (a, b) =>
              parseFloat(b.priceRange.minVariantPrice.amount) -
              parseFloat(a.priceRange.minVariantPrice.amount)
          )
        )
      case "titulo":
        return porExistencia(arr.sort((a, b) => a.title.localeCompare(b.title)))
      // MAYOR DESCUENTO PRIMERO. Lo de siempre al final, sin inventarle un
      // 0% a lo que no tiene oferta: `?? -1` deja las botas sin descuento
      // detrás incluso de un 0%, que no debería existir pero no cuesta nada
      // prever.
      case "descuento":
        return porExistencia(arr.sort((a, b) => (b.oferta?.pct ?? -1) - (a.oferta?.pct ?? -1)))
      default:
        return arr
    }
  }, [filtered, sortKey])

  /* "Hombre" / "Mujer" en la tarjeta, SOLO cuando la lista mezcla. En el
     catálogo completo dice de un vistazo si una bota es de hombre o de mujer
     —que a simple vista no siempre se sabe—; en /mujer serían 44 tarjetas
     repitiendo la misma palabra, que es ruido. Se decide mirando lo que hay en
     pantalla, así que ninguna ruta tiene que acordarse de pasarlo. */
  const generosMezclados = useMemo(
    () =>
      new Set(
        sorted.map(
          (p) => p.targetGender?.references?.edges?.[0]?.node?.handle ?? "sin"
        )
      ).size > 1,
    [sorted]
  )

  const activeCount =
    filters.vendors.size +
    filters.sizes.size +
    filters.types.size +
    filters.colors.size +
    filters.materials.size +
    filters.hormas.size +
    filters.generos.size +
    (filters.onlyAvailable ? 1 : 0)

  // Lo que el usuario PUEDE quitar. En /hombre/vaqueras el estilo lo impone la
  // ruta, no un clic: contarlo hacía aparecer "Limpiar (1)" y el "(1)" del
  // botón de filtros en móvil desde el primer render, y al pulsarlos no pasaba
  // nada, porque el siguiente render volvía a imponer initialStyle. Es la misma
  // razón por la que ese estilo tampoco genera chip. activeCount sigue siendo
  // el total (lo usan el "de N" del conteo y la puerta de "Cargar más").
  // Todo lo marcado se puede limpiar, el estilo de la ruta incluido: desde que
  // la URL manda, quitarlo deja ver la sección entera en vez de no hacer nada.
  const clearableCount = activeCount

  // Filtros activos, uno por chip, con la etiqueta ya resuelta. Los sets no
  // guardan lo mismo: vendors y sizes traen el valor crudo, types la etiqueta
  // canónica ("Vaqueras") y colors/materials/hormas el HANDLE del metaobjeto,
  // que hay que cruzar contra las facetas para tener un nombre legible.
  const chips = useMemo<Chip[]>(() => {
    const nombreDe = (arr: { handle: string; label: string }[], h: string) =>
      facetLabel(arr.find((f) => f.handle === h)?.label || h, locale)
    const out: Chip[] = []
    for (const v of filters.generos)
      out.push({ key: "generos", value: v, label: etiquetaGenero(v, t) })
    for (const v of filters.vendors) out.push({ key: "vendors", value: v, label: v })
    for (const v of filters.sizes) out.push({ key: "sizes", value: v, label: v })
    // El estilo de la sub-ruta YA lleva chip: desde que la URL manda, quitarlo
    // funciona igual que cualquier otro filtro. Antes no se pintaba porque
    // initialStyle lo habría repuesto y el chip no habría respondido al clic.
    for (const v of filters.types) out.push({ key: "types", value: v, label: facetLabel(v, locale) })
    for (const v of filters.colors) out.push({ key: "colors", value: v, label: nombreDe(facets.colors, v) })
    for (const v of filters.materials) out.push({ key: "materials", value: v, label: nombreDe(facets.materials, v) })
    for (const v of filters.hormas) out.push({ key: "hormas", value: v, label: nombreDe(facets.hormas, v) })
    if (filters.onlyAvailable) out.push({ key: "stock", value: "1", label: t("filters.inStock") })
    return out
  }, [filters, facets, locale, t])

  // Conteo con su unidad. Un listado de cintos no se cuenta en pares.
  const unidadDe = (n: number) => {
    const [uno, varios] =
      unidad === "piezas"
        ? (["listing.piece", "listing.pieces"] as const)
        : unidad === "combos"
          ? (["listing.combo", "listing.combos"] as const)
          : (["listing.pair", "listing.pairs"] as const)
    return t(n === 1 ? uno : varios)
  }

  // Contexto legible para el encabezado del PDF: la sección (de la ruta) + los
  // filtros activos, ej. "Hombre · Exóticas · Marca: Cabrera · En stock".
  const pdfContext = useMemo(() => {
    const en = locale === "en"
    const cap = (h: string) =>
      h.charAt(0).toUpperCase() + h.slice(1).replace(/-/g, " ")
    const labelsFrom = (
      set: Set<string>,
      arr: { handle: string; label: string }[]
    ) => [...set].map((h) => facetLabel(arr.find((f) => f.handle === h)?.label || h, locale))

    const seg = pathname.replace(/^\/(es|en)/, "").split("/").filter(Boolean)
    const base = seg[0]
    const parts: string[] = []
    if (base === "hombre") parts.push(en ? "Men" : "Hombre")
    else if (base === "mujer") parts.push(en ? "Women" : "Mujer")
    else if (base === "outlet") parts.push("Outlet")
    else if (base === "marcas" && seg[1]) parts.push(`${en ? "Brand" : "Marca"}: ${cap(seg[1])}`)
    else if (base === "accesorios") parts.push(en ? "Accessories" : "Accesorios")
    else parts.push(en ? "Catalog" : "Catálogo")

    if (filters.generos.size)
      parts.push([...filters.generos].map((g) => etiquetaGenero(g, t)).join(", "))
    if (filters.vendors.size) parts.push(`${en ? "Brand" : "Marca"}: ${[...filters.vendors].join(", ")}`)
    if (filters.types.size) parts.push([...filters.types].map((tp) => facetLabel(tp, locale)).join(", "))
    if (filters.sizes.size) parts.push(`${en ? "Size" : "Talla"}: ${[...filters.sizes].join(", ")}`)
    if (filters.colors.size) parts.push(labelsFrom(filters.colors, facets.colors).join(", "))
    if (filters.materials.size) parts.push(labelsFrom(filters.materials, facets.materials).join(", "))
    if (filters.hormas.size) parts.push(labelsFrom(filters.hormas, facets.hormas).join(", "))
    if (filters.onlyAvailable) parts.push(en ? "In stock" : "En stock")

    return parts.join("  ·  ")
  }, [pathname, locale, filters, facets, t])

  // Limpia TODOS los filtros de la URL (conserva la ruta, ej. /hombre/vaqueras
  // mantiene su estilo por la sub-ruta).
  const clearAll = () =>
    updateParams((params) => {
      for (const k of Object.values(PARAM)) params.delete(k)
      params.delete("stock")
      // En /hombre/botines, "Limpiar" quita también el estilo de la ruta, y
      // para que no vuelva hay que decirlo con el vacío explícito.
      if (initialStyle) params.set("estilo", "")
    })

  // Facets de UNA sola opción a la vez: elegir una sustituye a la anterior,
  // y tocar la elegida la quita. La horma lo es por decisión del dueño
  // (2026-09-16): una bota tiene una horma, y comparar "fina o redonda" no es
  // una búsqueda que nadie haga; en cambio saltar de una a otra sí, y con
  // casillas había que desmarcar la anterior a mano cada vez.
  // El sexo también: "Hombre" y "Mujer" marcados a la vez es el catálogo
  // entero, o sea el filtro apagado con dos casillas puestas. Tocar el que ya
  // está puesto lo quita, igual que la horma.
  const UNICOS: ReadonlySet<FacetKey> = new Set<FacetKey>(["hormas", "generos"])

  const toggle = (key: FacetKey, value: string) => {
    updateParams((params) => {
      const pk = PARAM[key]
      /* SE PARTE DEL ESTADO RESUELTO, no del parámetro crudo. En
         /hombre/botines el estilo de la ruta no está escrito en la URL: si se
         leyera solo el parámetro, marcar "Exóticas" escribiría `estilo=Exóticas`
         y los botines desaparecerían sin que nadie los hubiera desmarcado.
         Partiendo del estado, la URL acaba con los dos, que es lo que se ve en
         pantalla y lo que se comparte. */
      const current = new Set(filters[key])
      if (current.has(value)) current.delete(value)
      else if (UNICOS.has(key)) {
        current.clear()
        current.add(value)
      } else current.add(value)
      if (current.size > 0) params.set(pk, Array.from(current).join(","))
      else if (key === "types" && initialStyle) {
        // Vacío EXPLÍCITO: en una ruta con estilo, borrar el parámetro haría
        // que la ruta lo repusiera en el siguiente render.
        params.set(pk, "")
      } else params.delete(pk)
    })
  }

  const setOnlyAvailable = (checked: boolean) =>
    updateParams((params) => {
      if (checked) params.set("stock", "1")
      else params.delete("stock")
    })

  // === Scroll anchoring al filtrar ===
  // Al aplicar/quitar filtros la grid se encoge; el scroll (en px) se queda
  // igual, así que si el usuario venía scrolleado hacia abajo termina mirando
  // el footer ("como si la página lo mandara hasta abajo"). Lo regresamos al
  // inicio de los resultados — pero SOLO si el top de la grid ya salió del
  // viewport por arriba (venía scrolleado), y nunca en el primer render.
  const listingTopRef = useRef<HTMLDivElement>(null)
  const didMountRef = useRef(false)
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true
      return
    }
    const el = listingTopRef.current
    if (el && el.getBoundingClientRect().top < 0) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" })
    }
  }, [filters])

  return (
    <div
      ref={listingTopRef}
      className="scroll-mt-[124px] grid grid-cols-1 lg:grid-cols-[14rem_1fr] gap-8 lg:gap-10"
    >
      {/* Sidebar desktop / drawer mobile */}
      <aside
        ref={filtersRef}
        role={mobileOpen ? "dialog" : undefined}
        aria-modal={mobileOpen ? true : undefined}
        aria-label={mobileOpen ? t("filters.title") : undefined}
        className={`
          ${mobileOpen ? "fixed inset-0 z-50 bg-bg overflow-y-auto overscroll-contain" : "hidden"}
          lg:block lg:static lg:bg-transparent lg:overflow-visible lg:z-auto
        `}
      >
        {/* Header drawer mobile */}
        {mobileOpen && (
          <div className="flex items-center justify-between px-6 py-5 border-b border-border lg:hidden sticky top-0 bg-bg">
            <h2 className="display-s">{t("filters.title")}</h2>
            <button
              onClick={() => setMobileOpen(false)}
              aria-label={t("filters.close")}
              data-autofocus
              className="flex h-11 w-11 items-center justify-center -mr-2"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        {/* En escritorio la columna se queda pegada al desplazarse, pero además
            NECESITA ALTURA MÁXIMA Y DESPLAZAMIENTO PROPIO. Sin eso, `sticky`
            clava el borde de arriba y todo lo que sobresale por abajo queda
            inalcanzable: para ver los últimos filtros había que arrastrar la
            página entera, y el catálogo se iba contigo. Medido en producción,
            la columna mide 1750px y en una pantalla de 900 solo caben 776:
            quedaban 974px fuera de alcance.

            `overscroll-contain` es la otra mitad del arreglo: sin él, al llegar
            al final de la lista de filtros el desplazamiento salta a la página
            y vuelve a mover las botas, que es justo lo que se quería evitar. */}
        <div
          className={
            mobileOpen
              ? "px-6 py-4 space-y-6"
              : "space-y-6 lg:sticky lg:top-[124px] lg:max-h-[calc(100vh-148px)] lg:overflow-y-auto lg:overscroll-contain lg:pr-3"
          }
        >
          {/* Header sidebar desktop */}
          <div className="hidden lg:flex items-center justify-between pb-3 border-b border-border">
            <h2 className="eyebrow text-xs text-text">{t("filters.title")}</h2>
            {clearableCount > 0 && (
              <button onClick={clearAll} className="btn btn-ter">
                {t("filters.clear")} ({clearableCount})
              </button>
            )}
          </div>

          {/* Hombre / Mujer — metacampo shopify.target-gender.
              VA PRIMERO, antes que el estilo: es el corte más grueso del
              catálogo y lo primero que alguien decide. El orden que fijó el
              dueño para los demás (Estilo, Material, Color, Horma, y al final
              Talla, Marca, Disponibilidad) se queda igual debajo.

              SOLO SI EL LISTADO MEZCLA. En /mujer las 49 tarjetas son de
              mujer: un filtro con una sola opción no filtra nada, y marcado
              diría lo que la página ya dice. En /accesorios ningún cinto
              tiene el dato, así que tampoco sale.

              Fichas como las de la talla, no casillas: es una sola opción a la
              vez (ver UNICOS) y tocar la puesta la quita, que es la única
              forma de volver a ver las dos. */}
          {facets.generos.length > 1 && (
            <FilterSection title={t("filters.gender")}>
              <div
                role="radiogroup"
                aria-label={t("filters.gender")}
                className="flex flex-wrap gap-2"
              >
                {facets.generos.map((handle) => {
                  const puesto = filters.generos.has(handle)
                  const cuantas = allProducts.filter((p) =>
                    generosDe(p).includes(handle)
                  ).length
                  return (
                    <button
                      key={handle}
                      type="button"
                      role="radio"
                      aria-checked={puesto}
                      onClick={() => toggle("generos", handle)}
                      className={`inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-boton border px-3 cuerpo transition-colors duration-[180ms] ${
                        puesto
                          ? "border-text bg-text text-bg"
                          : "border-border text-text hover:border-text"
                      }`}
                    >
                      {etiquetaGenero(handle, t)}
                      {/* El conteo, al tamaño de .nota pero SIN su color: esa
                          clase pinta gris apagado, y sobre el fondo de tinta
                          del botón elegido no se leería. */}
                      <span
                        className={`text-[0.78125rem] tabular-nums ${
                          puesto ? "text-bg/70" : "text-text-muted"
                        }`}
                      >
                        {cuantas}
                      </span>
                    </button>
                  )
                })}
              </div>
            </FilterSection>
          )}

          {/* ORDEN POR DECISIÓN DEL DUEÑO (2026-09-16): Estilo, Material, Color,
              Horma, y después todo lo demás (Talla, Marca, Disponibilidad).
              Primero lo que describe la bota que se busca; la talla y la
              marca acotan al final. */}
          {/* Estilo */}
          {facets.types.length > 0 && (
            <FilterSection title={t("filters.style")}>
              <div className="space-y-2">
                {facets.types.map((type) => (
                  <label key={type} className="flex min-h-11 lg:min-h-0 items-center gap-2.5 cursor-pointer cuerpo">
                    <input
                      type="checkbox"
                      checked={filters.types.has(type)}
                      onChange={() => toggle("types", type)}
                      className="h-4 w-4 shrink-0 border-border accent-leather"
                    />
                    <span className="flex-1">{facetLabel(type, locale)}</span>
                    <span className="nota tabular-nums">
                      {allProducts.filter((p) => styleLabelsOf(p).includes(type)).length}
                    </span>
                  </label>
                ))}
              </div>
            </FilterSection>
          )}

          {/* Material — datos del metafield shopify.shoe-material */}
          {facets.materials.length > 0 && (
            <FilterSection title={t("filters.material")}>
              <div className="space-y-2">
                {facets.materials.map(({ handle, label }) => (
                  <label
                    key={handle}
                    className="flex min-h-11 lg:min-h-0 items-center gap-2.5 cursor-pointer cuerpo"
                  >
                    <input
                      type="checkbox"
                      checked={filters.materials.has(handle)}
                      onChange={() => toggle("materials", handle)}
                      className="h-4 w-4 shrink-0 border-border accent-leather"
                    />
                    <span className="flex-1">{facetLabel(label, locale)}</span>
                    <span className="nota tabular-nums">
                      {allProducts.filter((p) =>
                        extractTaxonomyValues(p.material).some((m) => m.handle === handle)
                      ).length}
                    </span>
                  </label>
                ))}
              </div>
            </FilterSection>
          )}

          {/* Color — datos del metafield shopify.color-pattern */}
          {facets.colors.length > 0 && (
            <FilterSection title={t("filters.color")}>
              <div className="space-y-2">
                {facets.colors.map(({ handle, label, hex }) => {
                  // Preferimos el HEX nativo del metaobject de Shopify; si no
                  // viene, caemos al LUT por nombre; y a gris neutro como último
                  // recurso. Nunca rompe.
                  const lut = hex ? null : lookupColor(label)
                  const swatchHex = hex ?? lut?.hex ?? "#B0B0B0"
                  const light = hex ? isLightHex(hex) : lut?.isLight ?? false
                  return (
                    <label
                      key={handle}
                      className="flex min-h-11 lg:min-h-0 items-center gap-2.5 cursor-pointer cuerpo"
                    >
                      <input
                        type="checkbox"
                        checked={filters.colors.has(handle)}
                        onChange={() => toggle("colors", handle)}
                        className="h-4 w-4 shrink-0 border-border accent-leather"
                      />
                      <span
                        aria-hidden
                        className={`h-4 w-4 shrink-0 border ${
                          light
                            ? "border-border-strong/40"
                            : "border-black/20"
                        }`}
                        style={{ backgroundColor: swatchHex }}
                      />
                      <span className="flex-1">{facetLabel(label, locale)}</span>
                      <span className="nota tabular-nums">
                        {allProducts.filter((p) =>
                          extractTaxonomyValues(p.color).some((c) => c.handle === handle)
                        ).length}
                      </span>
                    </label>
                  )
                })}
              </div>
            </FilterSection>
          )}

          {/* Horma — datos del metafield shopify.toe-style (Fina, Semicuadrada,
              Redonda, Cuadrada). De UNA sola a la vez: ver UNICOS en toggle. */}
          {facets.hormas.length > 0 && (
            <FilterSection title={t("filters.horma")}>
              {/* CON FIGURA, como en Tecovas. Una horma es una FORMA, y un
                  nombre solo no la explica: "Dubai" o "Semioval" no le dicen
                  nada a quien no compra botas seguido. El dibujo de la punta
                  vista desde arriba sí. Cada una es un botón redondo con el
                  contorno de la punta y el nombre debajo; la elegida se
                  invierte a tinta.

                  DOS POR FILA, no tres. Con tres, la celda mide 65px y
                  "Semicuadrada" mide 83: se salía 9px por la izquierda y la
                  columna —que tiene scroll propio, y por eso recorta— la
                  enseñaba como "emicuadrada". Y con cuatro hormas, la cuarta
                  quedaba sola abajo. A dos, la celda mide ~100px, cabe el
                  nombre más largo y las cuatro forman un cuadro 2×2. La
                  etiqueta se acota al ancho de la celda (max-w-full) para que
                  parta línea antes que desbordar. Si una horma no tiene
                  dibujo —una que se dé de alta mañana en Shopify— cae a sus
                  dos iniciales, no a un círculo vacío.

                  Son radios, no casillas: solo una horma a la vez. A diferencia
                  de un radio clásico, tocar la elegida la quita; si no, la única
                  forma de volver a "todas las hormas" sería el botón Limpiar. */}
              <div role="radiogroup" aria-label={t("filters.horma")} className="grid grid-cols-2 gap-x-2 gap-y-4">
                {facets.hormas.map(({ handle, label }) => {
                  const puesta = filters.hormas.has(handle)
                  const cuantas = allProducts.filter((p) =>
                    extractTaxonomyValues(p.toeStyle).some((h) => h.handle === handle)
                  ).length
                  return (
                    <button
                      key={handle}
                      type="button"
                      role="radio"
                      aria-checked={puesta}
                      onClick={() => toggle("hormas", handle)}
                      className="group flex cursor-pointer flex-col items-center gap-1.5"
                    >
                      <span
                        className={`flex h-12 w-12 items-center justify-center rounded-full border transition-colors duration-[180ms] ${
                          puesta
                            ? "border-text bg-text text-bg"
                            : "border-border bg-bg text-text group-hover:border-text"
                        }`}
                      >
                        {tieneIconoHorma(handle) ? (
                          <IconoHorma handle={handle} />
                        ) : (
                          <span className="nota">{facetLabel(label, locale).slice(0, 2)}</span>
                        )}
                      </span>
                      <span className={`nota max-w-full text-center leading-tight ${puesta ? "text-text" : "text-text-muted"}`}>
                        {facetLabel(label, locale)}
                        <span className="tabular-nums"> ({cuantas})</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </FilterSection>
          )}

          {/* Talla */}
          {facets.sizes.length > 0 && (
            <FilterSection title={t("filters.size")}>
              <div className="flex flex-wrap gap-2">
                {facets.sizes.map((size) => {
                  const active = filters.sizes.has(size)
                  return (
                    <button
                      key={size}
                      onClick={() => toggle("sizes", size)}
                      aria-pressed={active}
                      className={`h-11 min-w-11 px-3 cuerpo rounded-boton border transition-colors duration-[180ms] ${
                        active
                          ? "border-text bg-text text-bg"
                          : "border-border text-text hover:border-text"
                      }`}
                    >
                      {size}
                    </button>
                  )
                })}
              </div>
            </FilterSection>
          )}

          {/* Marca */}
          {facets.vendors.length > 0 && (
            <FilterSection title={t("filters.brand")}>
              <div className="space-y-2">
                {facets.vendors.map((vendor) => (
                  <label key={vendor} className="flex min-h-11 lg:min-h-0 items-center gap-2.5 cursor-pointer cuerpo">
                    <input
                      type="checkbox"
                      checked={filters.vendors.has(vendor)}
                      onChange={() => toggle("vendors", vendor)}
                      className="h-4 w-4 shrink-0 border-border accent-leather"
                    />
                    <span className="flex-1">{vendor}</span>
                    <span className="nota tabular-nums">
                      {allProducts.filter((p) => p.vendor === vendor).length}
                    </span>
                  </label>
                ))}
              </div>
            </FilterSection>
          )}

          {/* Disponibilidad */}
          <FilterSection title={t("filters.availability")}>
            <label className="flex min-h-11 lg:min-h-0 items-center gap-2.5 cursor-pointer cuerpo">
              <input
                type="checkbox"
                checked={filters.onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="h-4 w-4 shrink-0 border-border accent-leather"
              />
              {t("filters.inStock")}
            </label>
          </FilterSection>

          {/* Footer drawer mobile */}
          {mobileOpen && (
            <div className="pt-4 sticky bottom-0 bg-bg border-t border-border -mx-6 px-6 py-4 flex gap-3">
              <button onClick={clearAll} className="btn btn-sec flex-1">
                {t("filters.clear")}
              </button>
              <button onClick={() => setMobileOpen(false)} className="btn flex-1">
                {t("filters.show")} {filtered.length}
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main: toolbar + grid */}
      <div>
        {/* Toolbar — conteo, ordenar, botón de filtros (móvil) */}
        <div className="mb-6 pb-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <p className="nota">
            {sorted.length} {unidadDe(sorted.length)}
            {activeCount > 0 && (
              <span> {t("listing.of")} {allProducts.length}</span>
            )}
          </p>

          <div className="flex items-center gap-3">
            {/* Ordenar. 40px de alto y 1px de línea: es un control de listado,
                no un campo de formulario (esos son los 48px de .campo). */}
            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as SortKey)}
              aria-label={t("listing.sortBy")}
              className="h-11 md:h-10 px-3 cuerpo bg-bg border border-border hover:border-text focus:outline-none focus:border-text cursor-pointer"
            >
              {hayOfertas && (
                <option value={ORDEN_DESCUENTO}>{t("oferta.ordenDescuento")}</option>
              )}
              {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
                <option key={key} value={key}>
                  {t(SORT_LABELS[key] ?? "")}
                </option>
              ))}
            </select>

            {/* Móvil: abre el cajón de filtros. El conteo va entre paréntesis
                en el mismo texto; la burbuja redonda de antes escribía el
                número a 10px, por debajo del mínimo legible. */}
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden inline-flex h-11 items-center gap-2 px-4 border border-border cuerpo hover:border-text transition-colors duration-[180ms]"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="7" y1="12" x2="17" y2="12" />
                <line x1="10" y1="18" x2="14" y2="18" />
              </svg>
              {t("filters.title")}
              {clearableCount > 0 && <span>({clearableCount})</span>}
            </button>
          </div>
        </div>

        {/* Filtros activos. Van ARRIBA de la lista y no dentro del sidebar:
            en móvil el sidebar está cerrado y el usuario no veía nada de lo
            que tenía filtrado. */}
        {chips.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <span className="sr-only">{t("filters.activeTitle")}</span>
            {chips.map((chip) => (
              <button
                key={`${chip.key}-${chip.value}`}
                type="button"
                onClick={() =>
                  chip.key === "stock"
                    ? setOnlyAvailable(false)
                    : toggle(chip.key, chip.value)
                }
                aria-label={t("filters.removeAria").replace("{label}", chip.label)}
                className="inline-flex h-11 md:h-10 items-center gap-2 px-3 border border-border cuerpo hover:border-text transition-colors duration-[180ms]"
              >
                {chip.label}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            ))}
            <button onClick={clearAll} className="btn btn-ter min-h-11 ml-1">
              {t("filters.clearAll")}
            </button>
          </div>
        )}

        {/* Grid o empty state */}
        {sorted.length === 0 ? (
          activeCount > 0 ? (
            <div className="border border-border bg-bg-alt p-10 max-w-2xl">
              <p className="display-s text-text mb-2">
                {t("listing.noResults")}
              </p>
              <p className="cuerpo medida-lectura text-text-muted mb-6 last:mb-0">
                {t("listing.noResultsDesc")}
              </p>
              {/* Solo si hay algo que limpiar de verdad. En /hombre/rancho el
                  único "filtro" es el de la ruta, y ahí el botón no quitaba
                  nada: pintaba una salida que no existía. */}
              {clearableCount > 0 && (
                <button onClick={clearAll} className="btn btn-sec">
                  {t("filters.clearAll")}
                </button>
              )}
            </div>
          ) : (
            <EmptyProductsState
              title={t("listing.emptyTitle")}
              description={t("listing.emptyDesc")}
            />
          )
        ) : (
          <>
            {/* Cuántas botas se ven de un golpe. Tres por fila a cualquier
                ancho dejaba una pantalla de escritorio con seis botas y medio
                metro de aire a los lados. Ahora: dos en el teléfono, tres en
                tableta, cuatro desde 1280 y cinco desde 1600. No hay sexta
                fila posible sin romper los 1440px de caja del sitio (saldrían
                tarjetas de 162px, el tamaño que tienen en un teléfono). */}
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-6 md:gap-y-10 xl:grid-cols-4 3xl:grid-cols-5">
              {sorted.map((p) => (
                <ProductCard key={p.id} product={p} conGenero={generosMezclados} />
              ))}
            </div>

            {/* Cursor pagination — solo cuando hay más Y no hay filtros.
                Si el usuario está filtrando, "Cargar más" traería productos
                que probablemente no cumplen el filtro (mala UX); mejor le
                pedimos limpiar primero. */}
            {pageInfo?.hasNextPage && activeCount === 0 && (
              <div className="mt-12 text-center">
                <button
                  type="button"
                  disabled={loadingMore || !pageInfo.endCursor}
                  aria-busy={loadingMore}
                  onClick={async () => {
                    if (!pageInfo?.endCursor || loadingMore) return
                    setLoadingMore(true)
                    try {
                      // EL MISMO ORDEN QUE EL SERVIDOR. Si aquí se pidiera
                      // otro, "Cargar más" devolvería botas que ya están
                      // arriba y saltaría otras: la segunda página de un
                      // orden no empalma con la primera de otro.
                      const next = await loadMoreProducts({
                        after: pageInfo.endCursor,
                        first: 24,
                        sortKey: "CREATED_AT",
                        reverse: true,
                        // Y EL MISMO FILTRO, no solo el mismo orden: ver la
                        // nota de `consulta` arriba.
                        query: consulta,
                      })
                      setAllProducts((prev) => [...prev, ...next.products])
                      setPageInfo(next.pageInfo)
                    } catch (e) {
                      console.error("loadMoreProducts failed", e)
                    } finally {
                      setLoadingMore(false)
                    }
                  }}
                  className="btn btn-sec"
                >
                  {loadingMore ? t("listing.loading") : t("listing.loadMore")}
                </button>
              </div>
            )}

            {pageInfo?.hasNextPage && activeCount > 0 && (
              <div className="text-center mt-8 nota">
                {t("listing.clearToSeeMore")}
              </div>
            )}

            {/* Descargar la selección tal como está filtrada (PDF para
                imprimir, PNG para mandar por WhatsApp). Baja de la toolbar a
                aquí, en terciario: es herramienta de venta, no la acción
                principal de la pantalla. No puede irse al pie como el catálogo
                porque depende de `sorted` y de `pdfContext`, que solo existen
                dentro de este listado. */}
            <div className="mt-10 pt-6 border-t border-border">
              <PrintSelectionButton products={sorted} contexto={pdfContext} />
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function FilterSection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="pb-5 border-b border-border last:border-b-0">
      <p className="eyebrow text-text text-xs mb-3">{title}</p>
      {children}
    </div>
  )
}
