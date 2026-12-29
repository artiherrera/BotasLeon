import "server-only"
import { MOSTRAR_DESCUENTO_EN_SITIO } from "./config"
import { probarCatalogo, type Foto, type Registro } from "./sonda"

/**
 * LA ÚNICA FUENTE DE PRECIOS CON DESCUENTO DEL SITIO.
 *
 * Aquí NO se calcula ningún descuento: se le pregunta a Shopify qué cobra la
 * caja (ver sonda.ts) y se guarda la respuesta diez minutos. Si una bota no
 * está en la foto, sale a precio de lista.
 *
 * ── QUÉ CAMBIÓ Y POR QUÉ (2026-12-29) ────────────────────────────────────
 *
 * Esto leía `public/descuentos.json`, escrito antes de compilar, a un `const`
 * de módulo. La foto se tomaba en el build y no cambiaba jamás, y eso rompió
 * el sitio dos veces en el mismo mes y en las dos direcciones:
 *
 *   · el Buen Fin cerró a las 23:59 y botasleon.mx siguió diecinueve horas
 *     anunciando quince tachados que Shopify ya tenía apagados;
 *   · el 29 de diciembre el dueño creó tres descuentos y el sitio siguió
 *     enseñando precio de lista, porque el último build era del día 23.
 *
 * Y había UNA SEGUNDA CERRADURA en la misma puerta: una ventana de fechas
 * escrita a mano en config.ts. El 29 estaba cerrada desde el 27, así que
 * aunque el dato hubiera estado fresco no se habría pintado nada. Las dos se
 * han quitado. Hoy la regla es una sola y no tiene calendario:
 *
 *     HAY OFERTA SI SHOPIFY DEVUELVE DESCUENTO. SI NO, NO HAY.
 *
 * ── SIGUE SIENDO SÍNCRONA, Y NO ES PEREZA ────────────────────────────────
 *
 * `ofertaDe()` la llama `applyJudgeme`, por donde pasan TODOS los productos
 * del sitio. Volverla asíncrona habría obligado a tocar las siete funciones
 * de lib/shopify y el camino de precios entero de una tienda que está
 * cobrando. En vez de eso, la foto se refresca en `shopifyFetch` —el único
 * embudo por el que pasan todas las consultas de producto, y que ya es
 * asíncrono— y aquí solo se lee lo que ya está en memoria.
 *
 * ── SI LA SONDA FALLA ────────────────────────────────────────────────────
 *
 * Se usa la última foto buena hasta UNA HORA. Pasada esa hora, precio de
 * lista. Nunca se inventa un descuento, y nunca se arrastra uno viejo más de
 * una hora: enseñar un tachado que la caja no cobra es el error caro.
 */

export type Oferta = {
  /** Precio de lista: el que enseñaba el sitio antes de todo esto. */
  lista: number
  /** Lo que cobra la caja por una, sola en el carrito. */
  paga: number
  /** Lo que se ahorra, en dinero. Es el número que el cliente entiende. */
  ahorro: number
  /** El porcentaje ya redondeado, para la insignia. */
  pct: number
  moneda: string
}

/** Diez minutos: el encargo pide que un cambio se note en quince como mucho. */
const VIGENCIA_MS = 10 * 60 * 1000
/** Y una hora es lo máximo que se arrastra una foto si la sonda no responde. */
const CADUCIDAD_MS = 60 * 60 * 1000

let foto: Foto | null = null
let tomadaMs = 0
let enVuelo: Promise<void> | null = null

/**
 * Refresca la foto si hace más de diez minutos de la última.
 *
 * La llama `shopifyFetch`. Varias páginas regenerándose a la vez comparten la
 * misma promesa: sin esto, diez regeneraciones simultáneas lanzarían diez
 * sondas contra Shopify y se estrangularían entre ellas.
 */
export async function asegurarOfertas(): Promise<void> {
  if (!MOSTRAR_DESCUENTO_EN_SITIO) return
  if (foto && Date.now() - tomadaMs < VIGENCIA_MS) return
  if (enVuelo) return enVuelo
  enVuelo = (async () => {
    try {
      foto = await probarCatalogo()
      tomadaMs = Date.now()
    } catch (e) {
      // Se conserva la última buena; `vigente()` decide si todavía sirve.
      console.error("[ofertas] la sonda falló:", e instanceof Error ? e.message : e)
    } finally {
      enVuelo = null
    }
  })()
  return enVuelo
}

/** La foto, si aún se puede usar. Pasada la hora, nada. */
function vigente(): Foto | null {
  if (!MOSTRAR_DESCUENTO_EN_SITIO) return null
  if (!foto) return null
  if (Date.now() - tomadaMs > CADUCIDAD_MS) return null
  return foto
}

/** Cuándo se tomó la foto de precios, para poder decirlo en la página. */
export function generado(): string | null {
  return vigente()?.generado ?? null
}

function aOferta(r: Registro | undefined): Oferta | null {
  if (!r) return null
  const ahorro = r.lista - r.paga
  // Cinturón y tirantes: la sonda ya descarta lo imposible, pero esto es un
  // dato de entrada y un precio en cero no puede llegar nunca a la vista.
  if (!(r.paga > 0) || !(ahorro > 0.5)) return null
  return {
    lista: r.lista,
    paga: r.paga,
    ahorro: Number(ahorro.toFixed(2)),
    pct: r.pct ?? Math.round((ahorro / r.lista) * 100),
    moneda: r.moneda,
  }
}

/** La oferta de una bota, o null si no tiene. */
export function ofertaDe(handle: string): Oferta | null {
  const f = vigente()
  return f ? aOferta(f.productos[handle]) : null
}

/**
 * El mayor descuento vivo, para el "hasta X%" del cintillo y de la portada.
 *
 * SALE DE LOS MISMOS DATOS QUE LOS PRECIOS, y por eso no puede mentir: si el
 * 30% desaparece de Shopify, este número baja solo en diez minutos.
 */
export function descuentoMaximo(): number {
  const f = vigente()
  if (!f) return 0
  let max = 0
  for (const h of Object.keys(f.productos)) {
    const o = aOferta(f.productos[h])
    if (o && o.pct > max) max = o.pct
  }
  return max
}

/**
 * TODA la foto, por handle. La pide /api/descuentos, que es por donde la ven
 * los componentes de cliente.
 *
 * Sale de la misma `aOferta()` que usa el servidor a propósito: con dos
 * caminos distintos, el HTML y el navegador podrían discrepar en un precio, y
 * ese es justo el error que no se puede cometer aquí.
 */
export function mapaOfertas(): Record<string, Oferta> {
  const f = vigente()
  if (!f) return {}
  const out: Record<string, Oferta> = {}
  for (const h of Object.keys(f.productos)) {
    const o = aOferta(f.productos[h])
    if (o) out[h] = o
  }
  return out
}

/** Cuántas botas traen oferta hoy. Para la página de temporada. */
export function cuantasConOferta(): number {
  const f = vigente()
  if (!f) return 0
  return Object.keys(f.productos).filter((h) => aOferta(f.productos[h])).length
}
