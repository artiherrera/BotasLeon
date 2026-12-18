import { createHmac, timingSafeEqual } from "node:crypto"
import { MP_WEBHOOK_SECRET } from "./config"

/**
 * ¿Este aviso lo mandó Mercado Pago de verdad?
 *
 * La URL del webhook es pública: cualquiera puede descubrirla y mandarle un
 * JSON que diga "el pago 123 está aprobado". Sin esta comprobación, eso
 * bastaría para que el sitio creara un pedido pagado en Shopify y saliera un
 * par de botas por la puerta. Es la cerradura de la puerta trasera.
 *
 * CÓMO FIRMA MERCADO PAGO. Manda dos cabeceras:
 *
 *   x-signature:  ts=1704908010,v1=618c8534...
 *   x-request-id: bf0b2b21-4b0e-4b7e-...
 *
 * y la firma `v1` es un HMAC-SHA256, con el secreto del webhook, de esta
 * plantilla exacta —con los dos puntos y los punto y coma donde van, y el
 * punto y coma final, que es fácil de olvidar y rompe todo—:
 *
 *   id:{data.id};request-id:{x-request-id};ts:{ts};
 *
 * DOS DETALLES QUE CUESTAN UNA TARDE SI NO SE SABEN:
 *
 *   1. El `data.id` va en MINÚSCULAS si trae letras. Lo dice la documentación
 *      y no es cosmético: con mayúsculas el HMAC no cuadra nunca.
 *   2. El `id` que entra aquí es el de `data.id` del cuerpo —o el parámetro
 *      `data.id` de la URL—, NO el `id` del aviso.
 *
 * SE COMPARA EN TIEMPO CONSTANTE. Comparar dos hashes con `===` filtra, por
 * el tiempo que tarda, en qué carácter dejaron de parecerse; con suficientes
 * intentos eso permite adivinar una firma válida byte a byte. `timingSafeEqual`
 * tarda lo mismo siempre.
 *
 * ADEMÁS SE MIRA EL RELOJ. Una firma válida interceptada sirve para siempre si
 * nadie comprueba la marca de tiempo: cualquiera podría repetir el mismo aviso
 * dentro de un mes. Se rechaza lo que venga con más de diez minutos.
 */

/** Margen de reloj aceptado, en milisegundos. */
const VENTANA_MS = 10 * 60 * 1000

export type ResultadoFirma =
  | { valida: true }
  | { valida: false; motivo: string }

export function firmaValida(opciones: {
  firma: string | null
  requestId: string | null
  dataId: string | null
  ahoraMs?: number
}): ResultadoFirma {
  const { firma, requestId, dataId } = opciones
  const ahora = opciones.ahoraMs ?? Date.now()

  // Sin secreto no se valida NADA, y sin validar no se procesa: es preferible
  // perder un aviso (Mercado Pago reintenta) que crear un pedido falso.
  if (!MP_WEBHOOK_SECRET) return { valida: false, motivo: "sin MP_WEBHOOK_SECRET configurado" }
  if (!firma) return { valida: false, motivo: "falta la cabecera x-signature" }
  if (!dataId) return { valida: false, motivo: "falta data.id" }

  // x-signature: "ts=...,v1=..." — con posibles espacios alrededor de las comas.
  const partes = new Map<string, string>()
  for (const trozo of firma.split(",")) {
    const i = trozo.indexOf("=")
    if (i === -1) continue
    partes.set(trozo.slice(0, i).trim(), trozo.slice(i + 1).trim())
  }
  const ts = partes.get("ts")
  const v1 = partes.get("v1")
  if (!ts || !v1) return { valida: false, motivo: "x-signature sin ts o sin v1" }

  // El ts de Mercado Pago viene en SEGUNDOS.
  const tsMs = Number(ts) * 1000
  if (!Number.isFinite(tsMs)) return { valida: false, motivo: "ts no es un número" }
  if (Math.abs(ahora - tsMs) > VENTANA_MS) {
    return { valida: false, motivo: `ts fuera de ventana (${Math.round((ahora - tsMs) / 1000)}s)` }
  }

  // Minúsculas en el id: lo pide la documentación y sin eso el HMAC no cuadra.
  const id = dataId.toLowerCase()
  // request-id puede faltar; entonces su trozo se omite entero, no va vacío.
  const plantilla =
    `id:${id};` + (requestId ? `request-id:${requestId};` : "") + `ts:${ts};`

  const esperado = createHmac("sha256", MP_WEBHOOK_SECRET).update(plantilla).digest("hex")

  const a = Buffer.from(esperado, "utf8")
  const b = Buffer.from(v1, "utf8")
  if (a.length !== b.length) return { valida: false, motivo: "firma de largo distinto" }
  if (!timingSafeEqual(a, b)) return { valida: false, motivo: "firma no coincide" }

  return { valida: true }
}
