/**
 * El token de la Admin API, que aquí no es fijo: se canjea y caduca.
 *
 * La app "Botas Leon Pedidos MP" se creó en el Dev Dashboard, y esas no dan un
 * `shpat_` permanente: se pide uno con *client credentials* y **dura 24 horas**.
 * Si nadie lo renueva, un buen día los pagos entran y ningún pedido se crea —
 * y el fallo aparecería un día después de la última prueba, que es la peor
 * forma de descubrirlo.
 *
 * SE GUARDA EN MEMORIA DEL PROCESO, no en disco ni en DynamoDB. Cada instancia
 * de Lambda pide el suyo la primera vez y lo reutiliza mientras viva. No hace
 * falta compartirlo: pedirlo cuesta una petición y Shopify no cobra por ello.
 *
 * SE RENUEVA CON MEDIA HORA DE MARGEN. Un token que vence a mitad de una
 * creación de pedido deja el pago cobrado y el pedido sin crear; media hora de
 * colchón hace que eso no pueda pasar por los pelos.
 *
 * LAS LLAMADAS SIMULTÁNEAS COMPARTEN UNA SOLA PETICIÓN. Sin eso, diez avisos a
 * la vez pedirían diez tokens; con esto, el primero pide y los demás esperan
 * ese mismo.
 */

const DOMINIO =
  process.env.SHOPIFY_STORE_DOMAIN || process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN || ""
const CLIENT_ID = process.env.SHOPIFY_CLIENT_ID ?? ""
const CLIENT_SECRET = process.env.SHOPIFY_CLIENT_SECRET ?? ""

/** Margen antes de que venza, en milisegundos. */
const MARGEN_MS = 30 * 60 * 1000

let token: string | null = null
let venceMs = 0
let enVuelo: Promise<string> | null = null

/** ¿Hay con qué pedir un token? */
export const HAY_CREDENCIALES_ADMIN = Boolean(CLIENT_ID && CLIENT_SECRET)

async function pedir(): Promise<string> {
  const res = await fetch(`https://${DOMINIO}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      grant_type: "client_credentials",
    }),
  })
  const json = (await res.json().catch(() => ({}))) as {
    access_token?: string
    expires_in?: number
  }
  if (!res.ok || !json.access_token) {
    throw new Error(`No se pudo canjear el token de Admin (HTTP ${res.status})`)
  }
  token = json.access_token
  venceMs = Date.now() + (json.expires_in ?? 86400) * 1000
  return token
}

/** El token vigente, pidiéndolo o renovándolo si hace falta. */
export async function tokenAdmin(): Promise<string> {
  if (!HAY_CREDENCIALES_ADMIN) throw new Error("faltan SHOPIFY_CLIENT_ID / SHOPIFY_CLIENT_SECRET")
  if (token && Date.now() < venceMs - MARGEN_MS) return token
  if (enVuelo) return enVuelo
  enVuelo = pedir().finally(() => {
    enVuelo = null
  })
  return enVuelo
}
