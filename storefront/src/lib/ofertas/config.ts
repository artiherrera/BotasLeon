import { isMX } from "@/lib/market"
import { CAMPANA_GENERADA } from "@/lib/ofertas/campana-generada"

/**
 * LAS OFERTAS, VISIBLES DESDE EL PRIMER VISTAZO — el interruptor y las fechas.
 *
 * Los descuentos de esta tienda son DESCUENTOS AUTOMÁTICOS de Shopify, y la
 * Storefront API no los expone en el producto: solo aparecen cuando algo ya
 * está dentro de un carrito. Sin esto, el sitio enseñaría $5,299, el cliente
 * decidiría si le alcanza, y el precio de verdad —$3,709.30— no aparecería
 * hasta el carrito. Después de haber decidido.
 *
 * Lo que NO cambia: el precio lo sigue diciendo Shopify. Aquí no se calcula
 * ningún descuento a mano (ver lib/ofertas/datos.ts y el script que lo
 * alimenta). Lo único que cambia es DÓNDE se enseña lo que Shopify ya cobra.
 *
 * ESTE MÓDULO YA NO SABE NADA DEL BUEN FIN. La campaña de noviembre de 2026 se
 * desmontó el día 18, y con ella lib/buenfin.ts, el cintillo rojo y la página
 * con ese nombre. Lo que queda es el motor, que es genérico y sirve para la
 * siguiente temporada sin tocar más que las fechas.
 */

/**
 * EL INTERRUPTOR MAESTRO. En false el sitio enseña precio de lista en tarjeta
 * y ficha, y el descuento solo asoma en el carrito. No hay que tocar ni una
 * línea más para apagarlo todo.
 *
 * ENCENDIDO desde el 2026-11-18 para la rebaja de noviembre, que corre del 27
 * al 30 y lleva DOS nombres: Black Friday hasta el domingo, Cyber Monday el
 * lunes 30. Hasta el 27 no se pintó un solo tachado, porque
 * `descuentoVisible()` exige las TRES condiciones —interruptor, ventana y
 * build—. Encenderlo con nueve días de antelación fue a propósito: así el
 * workflow horario entraba en su ventana la víspera y disparaba el build que
 * hacía falta, en vez de depender de que alguien se acordara de desplegar el
 * viernes a medianoche.
 *
 * SE APAGA SOLO EL 1 DE DICIEMBRE, pero solo en lo que mira el reloj del
 * navegador. El catálogo horneado seguirá con los tachados puestos hasta que
 * alguien despliegue — ver la nota larga de la ventana, aquí abajo.
 */
/**
 * ⚠️ ESTE MÓDULO YA NO TIENE CALENDARIO (2026-12-29).
 *
 * Las campañas se anunciaban con una ventana de fechas escrita a mano aquí, y
 * eso falló en las dos direcciones en el mismo mes:
 *
 *   · el Buen Fin cerró a las 23:59 y el sitio siguió diecinueve horas
 *     anunciando quince tachados que Shopify ya tenía apagados;
 *   · el 29 de diciembre el dueño creó tres descuentos y el sitio siguió en
 *     precio de lista — la ventana configurada había cerrado el 27.
 *
 * El dueño lo zanjó: «hay oferta si Shopify devuelve descuento; si no, no
 * hay». Ahora el dato manda y no hay fecha que lo contradiga: lo que se
 * enseña sale de la sonda (lib/ofertas/sonda.ts), que le pregunta a la caja
 * cada diez minutos.
 *
 * `descuentoVisible()`, `enAntesala()`, `esPrimerDia()` y `esUltimoDia()` se
 * quedan como funciones —las llaman dieciocho archivos— pero las tres últimas
 * devuelven false siempre y la primera ya solo mira el interruptor. Neutralizar
 * en la raíz, en vez de desmontar dieciocho sitios de un golpe, deja el
 * comportamiento correcto hoy y el borrado del código muerto para después, sin
 * tocar el camino de precios de una tienda que está cobrando.
 *
 * Lo que NO se quita es `MOSTRAR_DESCUENTO_EN_SITIO`: apagarlo devuelve el
 * sitio a precio de lista en todas partes, y eso sigue siendo útil.
 */
export const MOSTRAR_DESCUENTO_EN_SITIO = true

/**
 * EL ROJO DE LA OFERTA. Lo usan la insignia de cada tarjeta y la pestaña de
 * temporada del menú. Dos constantes con el mismo color se separan en cuanto
 * alguien retoca una.
 *
 * No sale del sistema visual del sitio —que es crema y tinta— porque no es del
 * sitio: es de la temporada. Con texto blanco encima da 5.89:1, holgado para
 * la AA.
 */
export const ROJO_OFERTA = "#C8102E"

/**
 * LA REBAJA DE NOVIEMBRE DE 2026: del viernes 27 al lunes 30. Cuatro días
 * seguidos, los mismos descuentos — y DOS NOMBRES.
 *
 * Del 27 al 29 se llamó Black Friday; el lunes 30 se llama Cyber Monday, por
 * encargo del dueño ("vamos a mantener las ofertas del Black Friday, pero hoy
 * es el Cyber Monday"). LA REBAJA NO SE CORTA: es una sola ventana de
 * descuentos y lo único que cambia de un día para otro es cómo se llama en
 * pantalla. Las dos sub-ventanas de abajo solo reparten el NOMBRE; los
 * descuentos los manda REBAJA_INICIO/REBAJA_FIN.
 *
 * ESTAS FECHAS NO SON UNA OCURRENCIA: son las de los descuentos automáticos de
 * Shopify, cotejadas contra la tienda el 2026-11-30. Los nueve descuentos
 * vivos —"🔥 Hoy te ahorras 15/17/20/21/22/23/24/25/30%" y el del cinto al
 * 50%— van todos de `startsAt` 2026-11-27T06:00:00Z a `endsAt`
 * 2026-12-01T05:59:59Z, o sea del 27 a las 00:00 al 30 a las 23:59:59 en hora
 * de México. Si estas líneas se separan de lo que dice Shopify, el sitio
 * anuncia un precio que la caja no cobra, que es justo lo que el dueño puso
 * como condición de que no pasara.
 *
 * Van AQUÍ ARRIBA, antes que la ventana, porque la ventana las usa: un `const`
 * no existe antes de su propia línea y declararlas después revienta en
 * arranque con un ReferenceError, no en compilación.
 */
export const BLACK_FRIDAY_INICIO = "2026-11-27T00:00:00-06:00"
export const BLACK_FRIDAY_FIN = "2026-11-29T23:59:59-06:00"
export const CYBER_MONDAY_INICIO = "2026-11-30T00:00:00-06:00"
export const CYBER_MONDAY_FIN = "2026-11-30T23:59:59-06:00"

/**
 * Los dos extremos de la rebaja ENTERA, que es lo que miran los descuentos.
 * Son alias a propósito: el día que la rebaja cambie de fechas se toca un solo
 * sitio y las dos sub-ventanas del nombre siguen cuadrando.
 */
export const REBAJA_INICIO = BLACK_FRIDAY_INICIO
export const REBAJA_FIN = CYBER_MONDAY_FIN

/**
 * OFERTAS DE LA SEMANA — LAS FECHAS YA NO SE ESCRIBEN AQUÍ.
 *
 * Hasta el 2026-12-23 cada campaña pedía editar estas dos líneas. El dueño lo
 * cortó: «esto debe ser automático, no corregir por código cada nueva promo».
 * Y el motivo de fondo pesa más que la comodidad: Shopify YA SABE cuándo
 * empieza y acaba cada descuento, así que copiarlo aquí era mantener dos
 * copias del mismo dato. El día que se separan, el sitio anuncia precios que
 * la caja no cobra — que es exactamente lo que pasó al cerrar el Buen Fin, 19
 * horas con quince tachados muertos.
 *
 * Ahora salen de `scripts/generate-campana.mjs`, que en cada build le
 * pregunta a Shopify por sus descuentos automáticos activos y toma el
 * `startsAt` más temprano y el `endsAt` más tardío. Abrir o cerrar una
 * campaña se hace en Shopify y nada más.
 *
 * LO QUE NO CAMBIA: sigue haciendo falta un build. Amplify no regenera las
 * páginas solo (ver la nota larga de la ventana, más abajo). Lo que se quita
 * no es el despliegue, es el programador.
 *
 * Pueden ser null: sin descuentos automáticos con fecha no hay campaña, y
 * entonces la ventana no acota nada —no hace falta, porque sin descuentos
 * `descuentos.json` viene vacío y no hay un solo tachado que enseñar—.
 */
export const SEMANA_INICIO: string | null = CAMPANA_GENERADA.inicio
export const SEMANA_FIN: string | null = CAMPANA_GENERADA.fin

/**
 * EL COMBO DE LA SEMANA: un handle, a precio normal, con su rótulo.
 *
 * NO ES UNA OFERTA y por eso no vive en `descuentos.json`: es una pieza
 * destacada. Se pinta sin insignia y sin tachado —ponerle etiqueta de
 * descuento sería anunciar una rebaja que la caja no cobra—. En null, la
 * sección no existe.
 *
 * UN HANDLE POR SEMANA, Y YA NO SE ESCRIBE AQUÍ: sale del producto que lleve
 * la etiqueta `combo-semana` en Shopify. Se le pone a uno, se le quita al
 * anterior, y el siguiente build lo recoge. Sin ninguno etiquetado, null y la
 * sección no existe — que es la forma de quitarla sin tocar código.
 */
export const COMBO_DE_LA_SEMANA: string | null = CAMPANA_GENERADA.combo

/**
 * ¿LA CAMPAÑA ES SOLO DE MÉXICO?
 *
 * En true, `descuentoVisible()` devuelve false en el build de botasleon.com
 * pase lo que pase: ni tachados, ni cintillo, ni pestaña en rojo, y /ofertas
 * se queda en su estado vacío. Lo pidió el dueño para esta semana ("las
 * ofertas son solo para México").
 *
 * HACE FALTA UNA BANDERA Y NO BASTA CON LOS DATOS. La regla de esta casa es
 * que lo decidan los números medidos y no `isMX` —por eso `hayVitrina()` mira
 * el máximo real—, y funciona cuando los descuentos de Shopify distinguen
 * mercado. En noviembre de 2026 NO lo hacían: los automáticos que el dueño
 * creó para México aplicaron igual en dólares y la .com acabó con 31 botas
 * rebajadas. Si esta semana vuelve a pasar, sin esta bandera la .com se
 * llenaría de ofertas que el dueño dijo que eran de aquí.
 *
 * EN FALSE DESDE EL 2026-12-13, y lo decidió el dato. El descuento que el
 * dueño acabó creando —"🔥 Oferta de la semana 20%", del 13 al 20— está
 * publicado en los DOS mercados, México y Estados Unidos, y él lo dijo por
 * escrito al reportar el fallo. Dejar la bandera en true habría apagado en
 * botasleon.com un descuento que la caja de botasleon.com sí cobra: el cliente
 * en dólares vería $264 sin tachado y pagaría $211.20 al llegar al carrito.
 * Ese es exactamente el fallo que esta bandera existía para evitar, del revés.
 *
 * La instrucción anterior ("las ofertas son solo para México") era del día 12,
 * cuando todavía no había ningún descuento creado y no se sabía en qué
 * mercados iba a publicarse. Mandan los mercados del descuento.
 *
 * Se queda la bandera, no el valor: la próxima campaña que de verdad sea solo
 * de aquí la vuelve a poner en true y se acabó.
 */
export const CAMPANA_SOLO_MX = false

/**
 * LA VENTANA DE FECHAS.
 *
 * NO ES UNA GARANTÍA AUTOMÁTICA, Y AQUÍ SE DIJO QUE LO ERA. La versión
 * anterior de este comentario afirmaba que la ventana era "instantánea" y que
 * al minuto de cerrar una campaña el catálogo volvía a precio de lista "sin
 * compilar nada y sin que nadie tenga que acordarse". Es FALSO en este
 * despliegue:
 *
 *   Amplify NO regenera las páginas entre despliegues aunque declaren
 *   `export const revalidate = 60`. Está medido en producción y ya estaba
 *   escrito en el repo (ver BotasExoticas.tsx) ANTES de que esto se
 *   escribiera; no se cotejó.
 *
 * Lo que costó: el Buen Fin cerró el 17 de noviembre a las 23:59:59 y el
 * último build se hizo a las 19:29 de ese mismo día. Durante las 19 horas
 * siguientes botasleon.mx siguió enseñando 15 tachados y 15 "Ahorras" de
 * descuentos que Shopify ya tenía apagados. El sitio anunció precios que la
 * caja no cobraba, que era la única cosa que el dueño puso como condición de
 * que no pasara.
 *
 * LA REGLA QUE SÍ VALE: cerrar una campaña EXIGE UN DESPLIEGUE. Las fechas
 * sirven para que el build salga correcto, no para apagar nada por su cuenta.
 * Lo único que se apaga solo es lo que mira el reloj EN EL NAVEGADOR (los
 * cronómetros), porque ahí no hay nada horneado.
 *
 * Ambas en null mientras no haya campaña: manda el interruptor de arriba.
 * Cuando se pongan, en hora de México como el resto del sitio: una promoción
 * que terminara a la medianoche de cada quien seguiría viva dos horas más en
 * Tijuana que en León.
 */
export const INICIO_DESCUENTO: string | null = SEMANA_INICIO
export const FIN_DESCUENTO: string | null = SEMANA_FIN

/**
 * EL PORCENTAJE QUE SE ANUNCIA ANTES DE QUE EMPIECE una campaña, escrito a
 * mano.
 *
 * Antes de que arranquen los descuentos en Shopify no hay nada que simular y
 * el "hasta X%" no puede salir de los datos: sale de aquí. Es una PROMESA, y
 * el único número del sitio que no está respaldado por lo que la caja cobra
 * —en cuanto arranca la campaña manda otra vez la simulación y este número
 * deja de usarse—.
 *
 * Solo se usa en antesala, así que hoy no se pinta en ninguna parte.
 */
export const DESCUENTO_ANUNCIADO = 30

const INICIO_MS = INICIO_DESCUENTO ? Date.parse(INICIO_DESCUENTO) : null
/**
 * EL FIN DE LA REBAJA, EN MILISEGUNDOS Y EXPORTADO.
 *
 * Se exporta para que el NAVEGADOR pueda comprobarlo por su cuenta. No es un
 * lujo: el HTML de este sitio se hornea en el build y no se regenera solo
 * —medido el 2026-12-14 en produccion: `x-nextjs-cache: HIT` y el mismo HTML
 * byte a byte entre peticiones—, asi que `descuentoVisible()` mira el reloj
 * del BUILD, no el de ahora. Si un despliegue no sale a tiempo, el sitio se
 * queda anunciando tachados de descuentos que Shopify ya apago: eso costo 19
 * horas al cerrar el Buen Fin.
 *
 * El unico reloj que no depende de que alguien despliegue es el del cliente.
 * Ver lib/ofertas/caducidad.ts.
 */
export const FIN_DESCUENTO_MS: number | null = FIN_DESCUENTO
  ? Date.parse(FIN_DESCUENTO)
  : null

const FIN_MS = FIN_DESCUENTO_MS

/**
 * Los días del mes que anuncia la antesala ("del 13 al 17 de noviembre").
 *
 * Salen de la VENTANA configurada arriba, no de una campaña concreta: antes
 * los traía lib/buenfin.ts y eso ataba el motor a una campaña que ya pasó.
 *
 * Se leen de la cadena ISO y no con `new Date()` a propósito: construir una
 * fecha y pedirle el día la pasa por la zona horaria del visitante, y en
 * Madrid el 13 a las 00:00 de México ya es día 14. El mes va en el
 * diccionario.
 *
 * Sin ventana puesta valen 0 y no se pintan: `enAntesala()` ya devuelve false.
 */
const diaDe = (iso: string | null): number => (iso ? Number(iso.slice(8, 10)) : 0)
export const DIA_INICIO = diaDe(INICIO_DESCUENTO)
export const DIA_FIN = diaDe(FIN_DESCUENTO)

/**
 * ¿Se enseñan hoy los descuentos en el sitio?
 *
 * Recibe el "ahora" en vez de leer el reloj: el sitio es estático y se hornea
 * en el build. Sin fechas configuradas no depende de la hora y da igual lo que
 * se le pase.
 */
export function descuentoVisible(_ahoraMs: number = Date.now()): boolean {
  if (!MOSTRAR_DESCUENTO_EN_SITIO) return false
  // La bandera por mercado se queda: no es calendario, es "esta campaña no es
  // para la .com". Hoy en false. Ver CAMPANA_SOLO_MX.
  if (CAMPANA_SOLO_MX && !isMX) return false
  return true
}

/* ── Cómo se llama la temporada ────────────────────────────────────────────
 *
 * El mismo descuento se anuncia con nombre distinto según el día. Fuera de una
 * temporada con nombre, "ofertas" —que es la palabra honesta: el descuento
 * sigue ahí, lo que se acabó es el nombre de la campaña.
 *
 * EL BUEN FIN SE FUE DE AQUÍ. Era mexicano (una campaña de CONCANACO con la
 * banca de aquí) y por eso llevaba `soloMx`. Esa bandera se queda en la tabla
 * porque la siguiente campaña mexicana la volverá a necesitar.
 */
export type Evento = "blackfriday" | "cibermonday" | "semana" | "ofertas"

/**
 * UNA REBAJA, DOS NOMBRES. Las dos filas no son dos promociones: son el mismo
 * descuento llamándose distinto según el día, y por eso se pegan sin hueco
 * —el 29 a las 23:59:59 y el 30 a las 00:00:00— y sin solaparse. Un hueco
 * dejaría un minuto con la rebaja viva y sin nombre; un solape haría que
 * `eventoActual()` devolviera la primera fila y el nombre nuevo nunca saliera.
 */
const TEMPORADAS: { clave: Evento; inicio: number; fin: number; soloMx: boolean }[] = [
  {
    clave: "blackfriday",
    inicio: Date.parse(BLACK_FRIDAY_INICIO),
    fin: Date.parse(BLACK_FRIDAY_FIN),
    soloMx: false,
  },
  {
    clave: "cibermonday",
    inicio: Date.parse(CYBER_MONDAY_INICIO),
    fin: Date.parse(CYBER_MONDAY_FIN),
    soloMx: false,
  },
  /**
   * OFERTAS DE LA SEMANA, solo México. `soloMx` deja de ser la bandera que se
   * guardaba "para la siguiente campaña mexicana" y vuelve a usarse: en el
   * build de la .com `eventoActual()` nunca devuelve "semana", así que allá no
   * hay cintillo ni cuenta ni nombre de campaña.
   */
  {
    clave: "semana",
    // NaN cuando no hay campaña configurada: ninguna comparación con NaN es
    // cierta, así que `eventoActual()` simplemente no devuelve "semana".
    inicio: SEMANA_INICIO ? Date.parse(SEMANA_INICIO) : NaN,
    fin: SEMANA_FIN ? Date.parse(SEMANA_FIN) : NaN,
    soloMx: true,
  },
]

/**
 * Cómo se llama hoy la temporada.
 *
 * OJO: esto solo decide el NOMBRE. Que las fechas estén aquí no enciende nada
 * —eso lo hace MOSTRAR_DESCUENTO_EN_SITIO— ni se encendió solo el día 27:
 * hizo falta desplegar.
 *
 * Y CAMBIAR DE NOMBRE TAMBIÉN EXIGE DESPLEGAR, aunque suene a que no. El paso
 * de Black Friday a Cyber Monday se nota solo en lo que mira el reloj del
 * NAVEGADOR —el cintillo de la barra, la pestaña del menú, el resumen del
 * carrito—; la banda de la portada, el título de /ofertas y sus metadatos se
 * hornean en el build y se quedan con el nombre que tenían. O sea que a
 * medianoche el sitio se quedaría a medio renombrar: la mitad diciendo Cyber
 * Monday y la otra mitad Black Friday.
 */
export function eventoActual(ahoraMs: number = Date.now()): Evento {
  for (const t of TEMPORADAS) {
    if (t.soloMx && !isMX) continue
    if (ahoraMs >= t.inicio && ahoraMs <= t.fin) return t.clave
  }
  return "ofertas"
}

/**
 * La llave del diccionario con el nombre de la temporada: "Black Friday",
 * "Cyber Monday" u "Ofertas". El texto vive en el diccionario (una entrada por
 * evento) y no aquí: este módulo no debe saber escribir en dos idiomas.
 */
export function llaveNombreEvento(evento: Evento): string {
  return `oferta.nombre.${evento}`
}

/**
 * Las dos llaves del nombre PARTIDO EN DOS que pinta el cintillo ("Black" /
 * "Friday", "Cyber" / "Monday").
 *
 * El cintillo no puede partir `oferta.nombre.*` por el espacio y ya: hay
 * campañas de una sola palabra, y el corte de un lockup es una decisión de
 * diseño, no una operación de cadenas. Por eso cada mitad es su propia entrada
 * del diccionario; la segunda puede ir vacía y entonces el nombre va en un
 * renglón.
 */
export function llavesLockup(evento: Evento): [string, string] {
  return [`temporada.lockup1.${evento}`, `temporada.lockup2.${evento}`]
}

/**
 * ¿Tiene sentido la pestaña de temporada en el menú?
 *
 * Se decide con el número que el prebuild deja escrito y no con una condición
 * por mercado: el día que Shopify tenga descuentos para Estados Unidos —en
 * Black Friday, por ejemplo— la pestaña aparece sola allá también, sin tocar
 * nada. Con el interruptor apagado devuelve false siempre, que es lo que hoy
 * mantiene la pestaña fuera del menú.
 */
export function hayVitrina(maximoReal: number, ahoraMs: number = Date.now()): boolean {
  if (enAntesala(ahoraMs)) return true
  return descuentoVisible(ahoraMs) && maximoReal > 0
}

export function llaveVitrina(ahoraMs: number = Date.now()): string {
  if (enAntesala(ahoraMs)) return llaveNombreEvento(eventoAnunciado())
  return llaveNombreEvento(eventoActual(ahoraMs))
}

/**
 * LAS CAMPAÑAS CUYO NOMBRE NO CABE EN UNA PESTAÑA.
 *
 * "Ofertas de la semana" son cuatro palabras y veintiún caracteres. La fila
 * del menú está medida al píxel —ver la cuenta larga en MegaMenu.tsx, que se
 * rehizo al quitar Marcas— y el caso peor que cubre es "Cyber Monday", de
 * doce. Metido ahí, el nombre largo empujaba la fila hasta pasarse del ancho
 * disponible a 1150px y partía el menú.
 *
 * Esta lista NO es un apaño de maquetación: es la regla de que el nombre
 * completo de una campaña vive donde hay sitio para decirlo —la banda de la
 * portada, el cintillo de arriba, el título de /ofertas— y en una pestaña de
 * 82px va la palabra que el cliente busca, que es "Ofertas".
 */
const NOMBRE_LARGO: Evento[] = ["semana"]

/**
 * El nombre de la pestaña del menú: como `llaveVitrina()`, pero recortado a
 * "Ofertas" cuando la campaña tiene nombre largo.
 *
 * Va aparte y no sustituye a `llaveVitrina()` a propósito: la banda y el
 * cintillo SÍ deben decir "Ofertas de la semana", que es como se llama la
 * campaña. El que tiene el problema de ancho es el menú, y solo él.
 */
export function llaveVitrinaMenu(ahoraMs: number = Date.now()): string {
  const evento = enAntesala(ahoraMs) ? eventoAnunciado() : eventoActual(ahoraMs)
  return NOMBRE_LARGO.includes(evento) ? llaveNombreEvento("ofertas") : llaveVitrina(ahoraMs)
}

/**
 * EL EVENTO QUE ANUNCIA LA ANTESALA: el que empieza cuando abre la ventana.
 *
 * Sin esto, durante la antesala el sitio decía "Pronto en Botas León" y la
 * pestaña del menú decía "Ofertas", porque `eventoActual()` mira HOY y hoy
 * todavía no es Black Friday. Anunciar una campaña sin decir cuál es
 * desperdiciar el único nombre que el cliente ya reconoce.
 */
export function eventoAnunciado(): Evento {
  return INICIO_MS === null ? "ofertas" : eventoActual(INICIO_MS)
}

/**
 * LA RUTA DE LA PÁGINA NO CAMBIA CON LA TEMPORADA, aunque el título sí.
 *
 * Se llamó /buen-fin durante la campaña, por encargo del dueño. Al desmontarla
 * (2026-11-18) pasó a /ofertas, que es el nombre que no caduca: una dirección
 * con nombre de campaña envejece mal y deja enlaces muertos en cada anuncio y
 * cada correo que ya salió. Los enlaces viejos a /buen-fin siguen funcionando
 * con una redirección permanente (ver next.config.ts).
 */
export const RUTA_OFERTAS = "/ofertas"

/**
 * EL PRIMER INSTANTE DEL ÚLTIMO DÍA DE REBAJA, en hora de México.
 *
 * Se arma con la FECHA del cierre y la hora cero, no restándole 24 horas al
 * cierre: restar horas se equivoca en cuanto una campaña no termine justo a
 * las 23:59:59, y además daría "último día" a mitad del penúltimo.
 */
const INICIO_ULTIMO_DIA =
  FIN_DESCUENTO !== null ? Date.parse(FIN_DESCUENTO.slice(0, 10) + "T00:00:00-06:00") : null

/**
 * ¿Hoy es el último día de la rebaja?
 *
 * Es lo único verdaderamente nuevo que tiene que decir el Cyber Monday de esta
 * tienda: no es otra promoción, es el día en que se acaba la que ya hay. Y es
 * un dato COMPROBABLE —el cierre está en Shopify—, no la escasez inventada
 * tipo "quedan pocas" que esta tienda no puede afirmar porque no conoce el
 * inventario por talla.
 *
 * Se apaga solo: lo pinta el cintillo, que vive en el navegador y lee su
 * reloj. Fuera de la ventana de descuentos devuelve false, así que nunca
 * anuncia el último día de una rebaja que ya terminó.
 */
/**
 * ¿Hoy es el PRIMER día de la rebaja?
 *
 * Lo pide la promesa de entrega del cintillo ("Pide hoy y llega antes de
 * Navidad"), que el dueño quiso solo el día de arranque. Es el único mensaje
 * del sitio que depende del calendario y no de lo que cobra Shopify, así que
 * se apaga por su cuenta: lo calcula el navegador, y a las 00:00 del día 14
 * en hora de México deja de ser verdad y desaparece sin desplegar nada.
 *
 * Se mide como las VEINTICUATRO HORAS desde el arranque, no comparando
 * nombres de día: el inicio ya trae su desplazamiento (−06:00), así que la
 * cuenta es exacta y no pasa por la zona horaria de quien mira.
 */
export function esPrimerDia(_ahoraMs: number = Date.now()): boolean {
  return false
}

export function esUltimoDia(_ahoraMs: number = Date.now()): boolean {
  return false
}

/**
 * LA ANTESALA: la campaña está anunciada pero todavía no empieza.
 *
 * Antes de que arranquen los descuentos no hay nada que simular, así que el
 * sitio no puede enseñar tachados — pero sí puede decir lo que viene: en
 * antesala la portada anuncia DESCUENTO_ANUNCIADO y /ofertas enseña el aviso
 * con el botón de WhatsApp en vez de una rejilla vacía.
 *
 * Ya no depende de la fecha del Buen Fin sino de INICIO_DESCUENTO, que es lo
 * genérico: sin fecha de inicio configurada no hay campaña anunciada y no hay
 * antesala.
 *
 * EN LOS DOS MERCADOS desde el 2026-11-18. Llevaba un `if (!isMX) return
 * false` de cuando la campaña era el Buen Fin, que es de CONCANACO y la banca
 * mexicana. Black Friday es de los dos lados y el dueño lo pidió para las dos
 * tiendas. Qué campaña aplica en qué mercado lo decide la bandera `soloMx` de
 * TEMPORADAS, que es el único sitio donde debe vivir esa regla.
 */
export function enAntesala(_ahoraMs: number = Date.now()): boolean {
  return false
}

/**
 * Cuándo termina la temporada vigente, en ISO. Es lo que el JSON-LD publica
 * como `priceValidUntil`: decirle a Google hasta cuándo vale el precio que
 * está viendo, que es justo lo que evita que marque discrepancia cuando el
 * precio vuelva a subir.
 *
 * Fuera de campaña devuelve null y el dato no se publica: un precio de lista
 * no caduca.
 */
export function finDeTemporada(): string | null {
  return FIN_MS !== null ? new Date(FIN_MS).toISOString().slice(0, 10) : null
}
