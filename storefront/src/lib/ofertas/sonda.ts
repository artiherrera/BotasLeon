import "server-only"
import { COUNTRY } from "@/lib/market"

/**
 * LA SONDA: le pregunta a Shopify, EN TIEMPO DE EJECUCIÓN, qué cuesta de
 * verdad cada bota hoy.
 *
 * ── POR QUÉ DEJÓ DE SER UN SCRIPT DEL BUILD ──────────────────────────────
 *
 * Esto vivía en `scripts/generate-descuentos.mjs` y escribía
 * `public/descuentos.json` antes de compilar. Funcionaba, con una pega que
 * acabó costando dos veces lo mismo: la foto se tomaba al compilar y no
 * cambiaba nunca más. El 29 de diciembre el dueño creó tres descuentos y el
 * sitio siguió enseñando precio de lista, porque el último build era del 23.
 * Antes, el Buen Fin cerró a las 23:59 y el sitio anunció tachados muertos
 * diecinueve horas.
 *
 * Y NO ERA QUE LA PÁGINA NO SE REGENERARA —eso se creyó y era falso—. Las
 * páginas con precio llevan `revalidate = 60` y el ISR de Amplify sí corre:
 * medido el 23 de diciembre, con el mismo build, la portada cambió en un
 * minuto al despublicar tres productos. Lo congelado era EL DATO. Una página
 * regenerada volvía a leer la misma foto vieja.
 *
 * Así que la foto se toma aquí, cada diez minutos, en el servidor.
 *
 * ── CÓMO, SIN FREÍR LA API ───────────────────────────────────────────────
 *
 * Los descuentos de esta tienda son AUTOMÁTICOS y la Storefront API no los
 * expone en el producto: solo aparecen cuando algo está dentro de un carrito.
 * El script metía una bota por carrito —94 peticiones— para que ningún mínimo
 * de compra inflara el descuento.
 *
 * Aquí se hace en dos pasos, y el primero lo cambia todo: UN SOLO CARRITO CON
 * TODO EL CATÁLOGO basta para DETECTAR quién trae descuento. Medido el
 * 2026-12-13: 971 ms, 79 puntos de los 1000 del cubo, una petición, y
 * encontró exactamente las mismas botas con los mismos precios que las 94.
 * Después se confirma cada acierto con su propio carrito individual, que son
 * pocos (hoy ocho) y es donde de verdad importa no equivocarse: ese precio es
 * el que se le enseña al cliente.
 *
 * ── LAS DOS TRAMPAS QUE YA COSTARON DATOS FALSOS ─────────────────────────
 *
 * Se conservan tal cual del script, porque vuelven en cuanto alguien las
 * olvida:
 *
 *  1. UNA VARIANTE AGOTADA METIDA AL CARRITO DEVUELVE `totalAmount = 0`.
 *     Shopify crea la línea igual y no la cobra. Leído como descuento, son
 *     botas al 100% y precio $0 — 21 de ellas la primera vez. Solo se
 *     preguntan variantes `availableForSale` y se tira todo `paga <= 0`.
 *  2. EL ESTRANGULAMIENTO LLEGA COMO HTTP 200, con
 *     `errors[].extensions.code = "THROTTLED"`, no como 429. Mirando solo el
 *     status se dieron por perdidas 82 de 110 peticiones. Se reintenta por el
 *     CÓDIGO, con espera creciente y un pellizco al azar.
 */

const DOMAIN = process.env.SHOPIFY_STORE_DOMAIN
const TOKEN = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN
const VERSION = process.env.SHOPIFY_API_VERSION || "2025-01"
const ENDPOINT = DOMAIN ? `https://${DOMAIN}/api/${VERSION}/graphql.json` : ""

const REINTENTOS = 6
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms))

export type Registro = { lista: number; paga: number; moneda: string; pct: number }
export type Foto = { generado: string; productos: Record<string, Registro> }

type Json = { data?: unknown; errors?: Array<{ message?: string; extensions?: { code?: string } }> }

/** Una petición, con reintento ante estrangulamiento. Ver la trampa 2. */
async function pedir(query: string, intento = 1): Promise<Record<string, unknown>> {
  let res: Response
  try {
    res = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Storefront-Access-Token": TOKEN ?? "",
        Accept: "application/json",
      },
      body: JSON.stringify({ query }),
      /* NI `no-store` NI `force-cache`, Y LA PRIMERA ROMPIÓ EL BUILD.
       *
       * Con `no-store`, Next saca de la generación estática a CUALQUIER
       * página que acabe llamando aquí —"Dynamic server usage"— y el build
       * entero se cae: las 103 fichas, /mujer/[estilo], /accesorios/...
       *
       * No hace falta: el throttle de verdad es la caché en memoria de
       * datos.ts, diez minutos. Esto solo evita que dos sondas seguidas en el
       * mismo minuto repitan la misma petición. Peor caso, 10 + 1 = once
       * minutos de retraso, por debajo de los quince del encargo. */
      next: { revalidate: 60 },
    })
  } catch (e) {
    if (intento <= REINTENTOS) {
      await esperar(400 * 2 ** intento)
      return pedir(query, intento + 1)
    }
    throw e
  }
  if ((res.status === 429 || res.status >= 500) && intento <= REINTENTOS) {
    await esperar(400 * 2 ** intento)
    return pedir(query, intento + 1)
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`)

  const json = (await res.json()) as Json
  const estrangulado = json.errors?.some(
    (e) => e.extensions?.code === "THROTTLED" || /throttl/i.test(e.message ?? "")
  )
  if (estrangulado && intento <= REINTENTOS) {
    await esperar(400 * 2 ** intento + Math.random() * 400)
    return pedir(query, intento + 1)
  }
  if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join("; "))
  return (json.data ?? {}) as Record<string, unknown>
}

type VarianteFicha = { id: string; handle: string; lista: number }

/** Todas las variantes comprables del catálogo, una por producto y precio. */
async function variantes(): Promise<VarianteFicha[]> {
  const out: VarianteFicha[] = []
  const vistos = new Set<string>()
  let cursor: string | null = null
  for (let pagina = 0; pagina < 5; pagina++) {
    const d = (await pedir(`
      query @inContext(country: ${COUNTRY}) {
        products(first: 250${cursor ? `, after: "${cursor}"` : ""}) {
          pageInfo { hasNextPage endCursor }
          nodes {
            handle
            priceRange { minVariantPrice { amount } }
            variants(first: 50) {
              nodes { id availableForSale price { amount } }
            }
          }
        }
      }
    `)) as {
      products?: {
        pageInfo?: { hasNextPage?: boolean; endCursor?: string }
        nodes?: Array<{
          handle: string
          priceRange?: { minVariantPrice?: { amount: string } }
          variants?: { nodes?: Array<{ id: string; availableForSale: boolean; price: { amount: string } }> }
        }>
      }
    }
    for (const p of d.products?.nodes ?? []) {
      /* EL "ANTES" ES EL PRECIO QUE ENSEÑA LA PÁGINA, no el de una variante
         cualquiera. Esto costó un descuento falso EN PRODUCCIÓN el mismo día
         que se estrenó la sonda:

           Un combo tiene variantes a 4,500 y a 6,699. La ficha enseña el
           mínimo —4,500— porque eso es lo que pinta `minVariantPrice`. La
           sonda probó una variante de 6,699, la caja le cobró 4,500, y de ahí
           dedujo un 33% de descuento. Resultado: cinco combos anunciando
           "antes $6,699, ahora $4,500, ahorras $2,199" sobre un producto que
           siempre había costado 4,500. Un descuento inventado, que es
           exactamente lo único que esto no puede hacer jamás.

         La regla honesta es la del cliente: hay oferta si la caja cobra MENOS
         DE LO QUE LA PÁGINA DICE. Así que `lista` sale de `minVariantPrice`
         —el número de la ficha— y se prueba la variante disponible más
         barata, que es la que ese número representa. */
      const lista = parseFloat(p.priceRange?.minVariantPrice?.amount ?? "")
      if (!Number.isFinite(lista)) continue
      const disponibles = (p.variants?.nodes ?? []).filter((v) => v.availableForSale) // trampa 1
      if (disponibles.length === 0) continue
      const barata = disponibles.reduce((a, b) =>
        parseFloat(a.price.amount) <= parseFloat(b.price.amount) ? a : b
      )
      if (vistos.has(barata.id)) continue
      vistos.add(barata.id)
      out.push({ id: barata.id, handle: p.handle, lista })
    }
    if (!d.products?.pageInfo?.hasNextPage) break
    cursor = d.products.pageInfo.endCursor ?? null
    if (!cursor) break
  }
  return out
}

type Linea = {
  merchandise?: { id?: string; availableForSale?: boolean; price?: { amount: string } }
  cost?: { totalAmount?: { amount: string; currencyCode: string } }
}

/** Lo que un carrito dice de cada línea. */
async function carrito(ids: string[]): Promise<Linea[]> {
  const lineas = ids.map((id) => `{ merchandiseId: "${id}", quantity: 1 }`).join(", ")
  const d = (await pedir(`
    mutation @inContext(country: ${COUNTRY}) {
      cartCreate(input: { lines: [${lineas}] }) {
        userErrors { message }
        cart {
          lines(first: 250) {
            nodes {
              merchandise { ... on ProductVariant { id availableForSale price { amount } } }
              cost { totalAmount { amount currencyCode } }
            }
          }
        }
      }
    }
  `)) as { cartCreate?: { cart?: { lines?: { nodes?: Linea[] } } } }
  return d.cartCreate?.cart?.lines?.nodes ?? []
}

/**
 * ¿Es esto una oferta de verdad?
 *
 * Devuelve null ante cualquier cosa rara. Vale más una bota sin oferta que
 * una con un precio que la caja no respeta.
 */
function juzgar(lista: number, paga: number, moneda: string): Registro | null {
  if (!Number.isFinite(lista) || !Number.isFinite(paga)) return null
  if (paga <= 0) return null // trampa 1: agotada, no regalada
  if (paga > lista) return null
  if (!(lista - paga > 0.5)) return null // un céntimo es redondeo, no oferta
  return {
    lista: Number(lista.toFixed(2)),
    paga: Number(paga.toFixed(2)),
    moneda,
    pct: Math.round(((lista - paga) / lista) * 100),
  }
}

/** La foto completa: detectar con un carrito, confirmar uno por uno. */
export async function probarCatalogo(): Promise<Foto> {
  if (!DOMAIN || !TOKEN) throw new Error("sin credenciales de Shopify")

  const todas = await variantes()
  if (todas.length === 0) return { generado: new Date().toISOString(), productos: {} }
  const porId = new Map(todas.map((v) => [v.id, v]))

  // 1. DETECTAR. Un carrito con todo. Si el catálogo creciera por encima de
  //    lo que acepta una mutación, se parte en tandas de 200.
  const sospechosos: VarianteFicha[] = []
  for (let i = 0; i < todas.length; i += 200) {
    const tanda = todas.slice(i, i + 200)
    for (const l of await carrito(tanda.map((v) => v.id))) {
      const v = porId.get(l.merchandise?.id ?? "")
      if (!v) continue
      if (l.merchandise?.availableForSale === false) continue
      const paga = parseFloat(l.cost?.totalAmount?.amount ?? "")
      if (juzgar(v.lista, paga, l.cost?.totalAmount?.currencyCode ?? "")) sospechosos.push(v)
    }
  }

  // 2. CONFIRMAR, una por una y sola en su carrito. Es la diferencia entre
  //    "el carrito grande dio un número" y "esto es lo que la caja cobra por
  //    una sola": un mínimo de compra podría haber inflado el de arriba.
  const productos: Record<string, Registro> = {}
  for (let i = 0; i < sospechosos.length; i += 4) {
    const tanda = sospechosos.slice(i, i + 4)
    const hechos = await Promise.all(
      tanda.map(async (v) => {
        const lineas = await carrito([v.id]).catch(() => [])
        const l = lineas[0]
        if (!l || l.merchandise?.availableForSale === false) return null
        const r = juzgar(
          v.lista,
          parseFloat(l.cost?.totalAmount?.amount ?? ""),
          l.cost?.totalAmount?.currencyCode ?? ""
        )
        return r ? ([v.handle, r] as const) : null
      })
    )
    for (const h of hechos) if (h) {
      // Si un producto tiene dos precios con descuento, se queda el más
      // barato: es el que la tarjeta anuncia como "desde".
      const previo = productos[h[0]]
      if (!previo || h[1].paga < previo.paga) productos[h[0]] = h[1]
    }
    // El cubo se rellena a ~100 puntos/segundo y cada cartCreate cuesta 22.
    if (i + 4 < sospechosos.length) await esperar(600)
  }

  return { generado: new Date().toISOString(), productos }
}
