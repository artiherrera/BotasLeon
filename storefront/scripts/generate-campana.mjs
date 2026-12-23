/**
 * Genera src/lib/ofertas/campana-generada.ts: CUÁNDO corre la campaña y QUÉ
 * combo se destaca — preguntándoselo a Shopify, no a un humano.
 *
 * ── POR QUÉ EXISTE ───────────────────────────────────────────────────────
 *
 * Hasta el 2026-12-23 las fechas de cada campaña se escribían a mano en
 * lib/ofertas/config.ts. El dueño lo cortó en seco: «esto debe ser
 * automático, no corregir por código cada nueva promo». Tiene razón, y el
 * motivo no es comodidad:
 *
 *   · Shopify YA SABE las fechas. Cada descuento automático trae `startsAt` y
 *     `endsAt`. Copiarlas a mano es duplicar un dato que ya existe, y dos
 *     copias de un dato se separan: el día que se separen, el sitio anuncia
 *     precios que la caja no cobra. Eso pasó al cerrar el Buen Fin —19 horas
 *     con quince tachados muertos— y es la única cosa que el dueño puso como
 *     condición de que no volviera a pasar.
 *   · Y abrir una campaña dejó de necesitar un programador. Se crea el
 *     descuento en Shopify, se etiqueta el combo, y el siguiente build lo
 *     recoge.
 *
 * ── QUÉ CUENTA COMO CAMPAÑA ──────────────────────────────────────────────
 *
 * Los descuentos AUTOMÁTICOS activos que tienen fecha de fin. Tres exclusiones
 * y las tres a propósito:
 *
 *   · los de CÓDIGO (el cinto a mitad, los de WhatsApp, el 10% de Klaviyo) no
 *     son una campaña del sitio: no se anuncian en la vitrina y viven meses;
 *   · los automáticos SIN `endsAt` son permanentes, y uno solo estiraría la
 *     ventana hasta el infinito, dejando la vitrina encendida para siempre;
 *   · los de app (`DiscountAutomaticApp`) no exponen fechas.
 *
 * La ventana va del `startsAt` más temprano al `endsAt` más tardío. Si no hay
 * ninguno, no hay campaña y se escribe null: la vitrina se apaga sola en el
 * siguiente build.
 *
 * ── SI ESTO FALLA, NO SE TOCA NADA ───────────────────────────────────────
 *
 * Sin credenciales o con Shopify caído, el archivo se queda como estaba y el
 * build sigue. Escribir nulls sería apagar una campaña viva por un fallo de
 * red; y dejar las fechas viejas es inofensivo porque los tachados salen de
 * descuentos.json, que en ese escenario también viene vacío.
 */
import { writeFile, readFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..")
const SALIDA = join(ROOT, "src", "lib", "ofertas", "campana-generada.ts")

const DOMAIN = process.env.SHOPIFY_STORE_DOMAIN || process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN
const CLIENT_ID = process.env.SHOPIFY_CLIENT_ID
const CLIENT_SECRET = process.env.SHOPIFY_CLIENT_SECRET
const VERSION = process.env.SHOPIFY_API_VERSION || "2025-01"
const TOKEN_TIENDA = process.env.NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN

/** La etiqueta con la que el dueño marca el combo destacado en Shopify. */
const ETIQUETA_COMBO = "combo-semana"

/** Token de Admin de 24 h por client credentials. No hay token estático. */
async function tokenAdmin() {
  const res = await fetch(`https://${DOMAIN}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      grant_type: "client_credentials",
    }),
  })
  if (!res.ok) throw new Error(`token de Admin: ${res.status} ${await res.text()}`)
  const j = await res.json()
  if (!j.access_token) throw new Error("token de Admin: respuesta sin access_token")
  return j.access_token
}

async function admin(token, query) {
  const res = await fetch(`https://${DOMAIN}/admin/api/${VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": token },
    body: JSON.stringify({ query }),
  })
  const j = await res.json()
  if (j.errors?.length) throw new Error(j.errors.map((e) => e.message).join("; "))
  return j.data
}

async function tienda(query) {
  const res = await fetch(`https://${DOMAIN}/api/${VERSION}/graphql.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": TOKEN_TIENDA,
    },
    body: JSON.stringify({ query }),
  })
  const j = await res.json()
  if (j.errors?.length) throw new Error(j.errors.map((e) => e.message).join("; "))
  return j.data
}

/** La ventana de la campaña, según los descuentos automáticos con fecha. */
async function ventana(token) {
  const d = await admin(
    token,
    `query { discountNodes(first: 50, query: "status:active") { nodes { discount {
      __typename
      ... on DiscountAutomaticBasic { title startsAt endsAt }
      ... on DiscountAutomaticBxgy { title startsAt endsAt }
    } } } }`
  )
  const vivos = (d?.discountNodes?.nodes ?? [])
    .map((n) => n.discount)
    .filter((x) => x && x.startsAt && x.endsAt)
  if (vivos.length === 0) return { inicio: null, fin: null, titulos: [] }
  const inicio = vivos.map((x) => x.startsAt).sort()[0]
  const fin = vivos.map((x) => x.endsAt).sort().at(-1)
  return { inicio, fin, titulos: vivos.map((x) => x.title) }
}

/** El combo destacado: el producto marcado con la etiqueta en Shopify. */
async function combo() {
  const d = await tienda(
    `query { products(first: 5, query: "tag:${ETIQUETA_COMBO}") { nodes { handle title } } }`
  )
  const n = d?.products?.nodes ?? []
  return n.length ? { handle: n[0].handle, titulo: n[0].title, cuantos: n.length } : null
}

/** En hora de México, que es como se escribe todo lo demás del sitio. */
const aMexico = (iso) => {
  if (!iso) return null
  const d = new Date(iso)
  const t = new Date(d.getTime() - 6 * 60 * 60 * 1000)
  return t.toISOString().slice(0, 19) + "-06:00"
}

const cita = (v) => (v === null ? "null" : JSON.stringify(v))

async function main() {
  if (!DOMAIN || !CLIENT_ID || !CLIENT_SECRET) {
    console.warn("[campaña] sin credenciales de Admin — se deja el archivo como estaba")
    return
  }
  const token = await tokenAdmin()
  const v = await ventana(token)
  const c = TOKEN_TIENDA ? await combo().catch(() => null) : null

  const anterior = await readFile(SALIDA, "utf8").catch(() => "")
  const texto = `/**
 * GENERADO POR scripts/generate-campana.mjs EN CADA BUILD. No editar a mano:
 * el siguiente build lo pisa.
 *
 * Las fechas salen de los descuentos automáticos de Shopify y el combo, del
 * producto etiquetado "${ETIQUETA_COMBO}". Abrir o cerrar una campaña no
 * necesita tocar código: se hace en Shopify y lo recoge el siguiente build.
 *
 * Va versionado en git a propósito: si el script no puede hablar con Shopify,
 * el build compila con los últimos valores buenos en vez de romperse.
 */
export const CAMPANA_GENERADA: {
  inicio: string | null
  fin: string | null
  combo: string | null
  generado: string | null
} = {
  inicio: ${cita(aMexico(v.inicio))},
  fin: ${cita(aMexico(v.fin))},
  combo: ${cita(c?.handle ?? null)},
  generado: ${cita(new Date().toISOString())},
}
`
  // Comparar sin la marca de tiempo: si no cambió nada, no se reescribe.
  const sinFecha = (s) => s.replace(/generado: "[^"]*"/, "")
  if (sinFecha(anterior) === sinFecha(texto)) {
    console.log("[campaña] sin cambios")
  } else {
    await writeFile(SALIDA, texto)
  }
  console.log(
    `[campaña] ventana ${aMexico(v.inicio) ?? "—"} → ${aMexico(v.fin) ?? "—"}` +
      ` · ${v.titulos.length} descuento(s): ${v.titulos.join(" | ") || "ninguno"}` +
      `\n[campaña] combo: ${c ? `${c.handle} (${c.titulo})` : "ninguno etiquetado " + ETIQUETA_COMBO}` +
      (c && c.cuantos > 1 ? ` — OJO, hay ${c.cuantos} etiquetados y se toma el primero` : "")
  )
}

await main().catch((e) => {
  console.warn("[campaña] falló, se deja el archivo como estaba:", e.message)
})
