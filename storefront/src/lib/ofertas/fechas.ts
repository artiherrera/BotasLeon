import { FIN_DESCUENTO } from "./config"

/**
 * LA FECHA DE CIERRE DE LA CAMPAÑA, EN PALABRAS — una sola fuente.
 *
 * La página de ofertas, el cintillo de arriba, la tarjeta y la ficha dicen
 * todos cuándo se acaba la rebaja, con distinto nivel de detalle ("termina el
 * domingo 20 de diciembre", "termina el domingo 20", "Oferta hasta el 20 de
 * dic"). Los cuatro salen de AQUÍ, y aquí sale de `FIN_DESCUENTO`.
 *
 * POR QUÉ NO VA EL MES EN EL DICCIONARIO. Las entradas de la antesala de
 * noviembre llevan "de noviembre" escrito dentro de la cadena, y eso es
 * exactamente lo que hay que dejar de hacer: el día que la campaña cambie de
 * mes, el diccionario sigue anunciando el anterior en cuatro sitios a la vez.
 * El diccionario se queda con la FORMA de la frase ("Termina el {dia} {d} de
 * {mes}") y los nombres los pone Intl, que no puede desmentir a la fecha.
 *
 * SE LEE DE LA CADENA ISO, NO CON `new Date(iso)`. Construir la fecha con su
 * desplazamiento y luego pedirle el día la pasa por la zona horaria de quien
 * mira: en Madrid, el 20 a las 23:59 de México ya es el 21. Se toman los
 * números del texto y se arma una fecha en UTC, que es pura y da el mismo
 * resultado en el build y en cualquier navegador. Misma regla que `diaDe()` en
 * config.ts.
 */

export type CierreCampana = {
  /** 20 */
  dia: number
  /** "domingo" · "Sunday" */
  diaSemana: string
  /** "diciembre" · "December" */
  mes: string
  /** "dic" · "Dec" — para el renglón corto de la tarjeta. */
  mesCorto: string
}

/** El punto y la coma con que algunas versiones de ICU cierran "dic." */
const sinPunto = (s: string) => s.replace(/\.+$/, "")

function fechaUtc(iso: string): Date | null {
  const y = Number(iso.slice(0, 4))
  const m = Number(iso.slice(5, 7))
  const d = Number(iso.slice(8, 10))
  if (!y || !m || !d) return null
  return new Date(Date.UTC(y, m - 1, d))
}

/**
 * Cómo se dice la fecha de cierre en este idioma, o null si no hay campaña
 * con fecha. Sin fecha, quien llama no pinta el renglón —no se inventa uno—.
 */
export function cierreCampana(locale: string): CierreCampana | null {
  if (!FIN_DESCUENTO) return null
  const f = fechaUtc(FIN_DESCUENTO)
  if (!f) return null
  const bcp = locale === "en" ? "en-US" : "es-MX"
  const di = (opciones: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(bcp, { ...opciones, timeZone: "UTC" }).format(f)
  return {
    dia: f.getUTCDate(),
    diaSemana: di({ weekday: "long" }),
    mes: di({ month: "long" }),
    mesCorto: sinPunto(di({ month: "short" })),
  }
}

/**
 * "Termina el domingo 20 de diciembre" — la frase larga, para el encabezado de
 * /ofertas. `plantilla` es el texto ya traducido con sus huecos.
 */
export function frase(plantilla: string, c: CierreCampana): string {
  return plantilla
    .replace("{dia}", c.diaSemana)
    .replace("{d}", String(c.dia))
    .replace("{mes}", c.mes)
    .replace("{mesCorto}", c.mesCorto)
}
