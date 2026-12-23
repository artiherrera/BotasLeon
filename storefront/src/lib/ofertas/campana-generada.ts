/**
 * GENERADO POR scripts/generate-campana.mjs EN CADA BUILD. No editar a mano:
 * el siguiente build lo pisa.
 *
 * Las fechas salen de los descuentos automáticos de Shopify y el combo, del
 * producto etiquetado "combo-semana". Abrir o cerrar una campaña no necesita
 * tocar código: se hace en Shopify y lo recoge el siguiente build.
 *
 * Va versionado en git a propósito: si el script no puede hablar con Shopify,
 * el build compila con los últimos valores buenos en vez de romperse.
 *
 * ── ESTOS VALORES SON DE MANO, Y POR QUÉ (2026-12-23) ────────────────────
 *
 * La app de Admin de Shopify ("Botas Leon Pedidos MP") se creó sin el permiso
 * `read_discounts`, así que hoy el script no puede leer las fechas y deja el
 * archivo como está. En cuanto ese permiso se añada en el Dev Dashboard, el
 * script toma el mando y estas líneas dejan de tocarse nunca más.
 *
 * Cotejado contra Shopify el 2026-12-23: los dos descuentos automáticos vivos
 * —"🔥 Oferta de la semana 20% · al 27 dic" (cinco botas) y el del 15% (tres)—
 * van de 2026-12-23T02:55:00Z a 2026-12-28T05:59:59Z, o sea del 22 a las 20:55
 * al 27 a las 23:59:59 en hora de México. El cierre cuadra al segundo.
 */
export const CAMPANA_GENERADA: {
  inicio: string | null
  fin: string | null
  combo: string | null
  generado: string | null
} = {
  inicio: "2026-12-22T20:55:00-06:00",
  fin: "2026-12-27T23:59:59-06:00",
  // NULL, no el de la semana pasada: el dueño pidió revisar que no siguiera
  // siendo aquel, y hoy no hay ningún producto con la etiqueta "combo-semana"
  // en Shopify. Sin etiquetado, la sección no se pinta — que es la forma de
  // quitarla sin tocar código. Para que vuelva, se etiqueta un combo allá.
  combo: null,
  generado: null,
}
