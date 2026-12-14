import type { Evento } from "@/lib/ofertas/config"

/**
 * EL TEMA DE CADA CAMPAÑA.
 *
 * Vive en su propio módulo, SIN "use client", a propósito: lo usan el cintillo
 * de la barra (componente de cliente, porque lleva reloj) y la banda de la
 * portada (de servidor). Mientras estuvo dentro del cintillo, la banda
 * reventaba la portada entera con "Attempted to call fondoTemporada() from the
 * server but fondoTemporada is on the client" — un 500, no un aviso.
 *
 * El Buen Fin era rojo porque su manual de marca lo mandaba. Black Friday no
 * tiene dueño ni manual: lo que lo identifica es el NEGRO, y aquí eso obliga a
 * una decisión, porque la barra de avisos normal ya es oscura (la tinta del
 * sitio, #191A19). Un negro casi igual no se leería como campaña, se leería
 * como un fallo de color.
 *
 * Por eso el fondo es NEGRO PURO y, sobre todo, por eso entra un ACENTO: el
 * latón #C9A227. Es lo que hace que la franja se lea distinta de un vistazo, y
 * no es un dorado cualquiera — es el tono del herraje de una bota y el vecino
 * cálido del cuero #6B4A2E que ya es el único acento del sitio. Un Black
 * Friday en rojo o en morado sería de cualquier tienda; este es de una que
 * vende cuero.
 *
 * Contraste medido sobre el negro: el latón da 8.6:1 y el blanco 21:1, los dos
 * de sobra para la AA incluso en el texto chico de las unidades.
 *
 * EL CYBER MONDAY LLEVA EL MISMO TRAJE, Y ES UNA DECISIÓN, no un olvido. La
 * tentación era el azul eléctrico de pantalla con que lo visten las demás
 * tiendas, y hay tres razones para no hacerlo:
 *
 *   1. ES LA MISMA REBAJA. Los descuentos de Shopify no se cortan el domingo a
 *      medianoche: corren del 27 al 30 sin tocarse. Cambiar el color del
 *      último día anunciaría una promoción nueva que no existe.
 *   2. ESTE `fondo` ES LA TINTA DE LA ETIQUETA DE PRECIO. No pinta solo la
 *      franja de arriba: lo usa InsigniaDescuento en las más de cuarenta
 *      tarjetas con descuento del catálogo. Cambiarlo de madrugada repintaría
 *      el catálogo entero por un día.
 *   3. UN AZUL DE PANTALLA SERÍA DE CUALQUIER TIENDA. El latón se eligió
 *      porque es el tono del herraje de una bota; es lo único de esta franja
 *      que dice que detrás hay un taller en León.
 *
 * Lo que SÍ distingue al Cyber Monday aquí es que es el último día, y eso lo
 * dice el cintillo con palabras (ver esUltimoDia() en ofertas/config.ts).
 */
export const TEMAS: Record<Evento, { fondo: string; acento: string; cifra: string }> = {
  blackfriday: { fondo: "#000000", acento: "#C9A227", cifra: "#000000" },
  cibermonday: { fondo: "#000000", acento: "#C9A227", cifra: "#000000" },
  /**
   * OFERTAS DE LA SEMANA: EL ROJO DE LA OFERTA, y no el negro con latón.
   *
   * El negro y el latón son el traje de Black Friday —ahí el negro ES la
   * campaña—. Esta no es una fecha del calendario de nadie: es la rebaja de la
   * casa, y repintarla de negro la disfrazaría de Black Friday en diciembre.
   *
   * Hay además una razón de coherencia que pesa más que el gusto: `PriceMSI`
   * pinta el precio rebajado y el renglón de "Ahorras" en ROJO_OFERTA, y eso
   * está escrito en el componente, no en esta tabla. En noviembre eso dejó las
   * tarjetas con el precio en rojo y la insignia en negro. Con el rojo aquí,
   * la barra de arriba, la insignia de cada foto, la pestaña del menú y el
   * precio de la tarjeta son el mismo rojo: una campaña, un color.
   *
   * El ACENTO es blanco y no el latón: #C9A227 sobre este rojo da 2.2:1 y no
   * cumpliría ni como texto grande. El blanco da 5.89:1.
   */
  semana: { fondo: "#C8102E", acento: "#FFFFFF", cifra: "#C8102E" },
  // Fuera de campaña el cintillo no se pinta, pero el tipo exige la fila.
  ofertas: { fondo: "#191A19", acento: "#C9A227", cifra: "#191A19" },
}

/** El fondo que le toca a la barra y a la banda mientras dura la campaña. */
export function fondoTemporada(evento: Evento): string {
  return TEMAS[evento].fondo
}

/**
 * El color de la CIFRA: el que va sobre casilla clara.
 *
 * Lo estrenó el cronómetro del cintillo (casillas blancas con los dígitos en
 * el color de la campaña) y desde el 2026-12-13 lo usa también la casilla del
 * porcentaje en el botón de Ofertas del menú. Es un accesor y no un
 * `TEMAS[x].cifra` suelto en cada componente para que el día que una campaña
 * necesite otra regla —un dorado que no se lea sobre blanco, por ejemplo— se
 * cambie en un sitio.
 */
export function cifraTemporada(evento: Evento): string {
  return TEMAS[evento].cifra
}
