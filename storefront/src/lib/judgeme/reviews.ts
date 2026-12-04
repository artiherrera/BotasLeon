/**
 * Reseñas de Judge.me para la tienda (headless).
 *
 * El widget por-producto de Judge.me no cachea para tiendas headless (devuelve
 * vacío), pero el widget "all_reviews_page" SÍ trae TODAS las reseñas publicadas
 * (con producto, autor y fotos) usando el token PÚBLICO de solo lectura. Traemos
 * ese HTML y lo parseamos con DOMParser → objetos Review.
 *
 * Lo usan: ProductReviews (filtra por handle en la PDP) y HomeReviewsCarousel
 * (todas, para la prueba social del home). Corre SOLO en cliente (DOMParser).
 */
const PUBLIC_TOKEN = "iIcQclYkCEcfwi_C0LCAJNDDxqU"
const SHOP = "na4ngw-dn.myshopify.com"

export type JudgemeReview = {
  id: string
  rating: number
  author: string
  date: string
  title: string
  body: string
  photos: string[]
  verified: boolean
  /** Handle del producto reseñado (para filtrar/enlazar). "" si no se pudo leer. */
  handle: string
}

/** Trae y parsea TODAS las reseñas publicadas de la tienda. Solo en cliente. */
export async function fetchAllReviews(): Promise<JudgemeReview[]> {
  const res = await fetch(
    `https://judge.me/api/v1/widgets/all_reviews_page?api_token=${PUBLIC_TOKEN}&shop_domain=${SHOP}&platform=shopify`
  )
  const data = (await res.json()) as { all_reviews?: string }
  const doc = new DOMParser().parseFromString(data.all_reviews ?? "", "text/html")
  const out: JudgemeReview[] = []
  doc.querySelectorAll(".jdgm-rev").forEach((el) => {
    const href = el.querySelector(".jdgm-rev__prod-link")?.getAttribute("href") ?? ""
    const m = href.match(/\/products\/([^#?/]+)/)
    /**
     * LAS FOTOS SE BUSCAN EN DOS SITIOS, y el orden importa.
     *
     * Judge.me pinta cada foto como un <a class="jdgm-rev__pic-link"> con la
     * imagen GRANDE en el href, y dentro un <img> con una versión chica. Se
     * prefiere el <img> porque su URL ya viene al tamaño de miniatura: tirar
     * del href serviría un 1024 dentro de un cuadro de 64px.
     *
     * Pero el <img> es lo que el widget carga en diferido, y el día que
     * cambien a un marcador de posición —o a un `srcset` sin `src`— las fotos
     * desaparecerían del sitio sin un solo error en consola. Por eso el href
     * del enlace va detrás como red: misma foto, otra talla. El de-duplicado
     * es por la URL SIN parámetros, así que las dos variantes de la misma foto
     * cuentan como una y gana la primera, que es la chica.
     */
    const seen = new Set<string>()
    const deImg = Array.from(el.querySelectorAll("img")).map(
      (img) => img.getAttribute("data-src") || img.getAttribute("src") || ""
    )
    const deEnlace = Array.from(el.querySelectorAll(".jdgm-rev__pic-link")).map(
      (a) => a.getAttribute("data-mfp-src") || a.getAttribute("href") || ""
    )
    const photos = [...deImg, ...deEnlace]
      .filter((s) => s.includes("review-images"))
      .filter((s) => {
        const base = s.split("?")[0]
        if (seen.has(base)) return false
        seen.add(base)
        return true
      })
    out.push({
      id: el.getAttribute("data-review-id") ?? String(out.length),
      rating:
        parseInt(
          el.querySelector(".jdgm-rev__rating")?.getAttribute("data-score") ?? "0",
          10
        ) || 0,
      author: el.querySelector(".jdgm-rev__author")?.textContent?.trim() || "",
      date: el.querySelector(".jdgm-rev__timestamp")?.getAttribute("data-content") ?? "",
      title: el.querySelector(".jdgm-rev__title")?.textContent?.trim() ?? "",
      body: el.querySelector(".jdgm-rev__body")?.textContent?.trim() ?? "",
      verified: el.getAttribute("data-verified-buyer") === "true",
      photos,
      handle: m ? m[1] : "",
    })
  })
  return out
}

/**
 * La fecha de una reseña tal como la escribe Judge.me ("2026-12-04 02:14:36
 * UTC"), que no es una fecha ISO: sin la T ni la Z, Safari la rechaza entera.
 */
function parseFecha(s: string): Date {
  return new Date(s.replace(" UTC", "").replace(" ", "T") + "Z")
}

/**
 * La fecha de una reseña en milisegundos, para ORDENAR.
 *
 * Devuelve 0 si no se pudo leer, así que una fecha rota manda la reseña al
 * final en vez de tumbar el orden entero.
 */
export function tiempoResena(s: string): number {
  const t = parseFecha(s).getTime()
  return Number.isNaN(t) ? 0 : t
}

/** Formatea la fecha de una reseña al locale dado. */
export function formatReviewDate(s: string, dateLocale: string): string {
  const d = parseFecha(s)
  if (Number.isNaN(d.getTime())) return s.slice(0, 10)
  return d.toLocaleDateString(dateLocale, { day: "numeric", month: "short", year: "numeric" })
}
