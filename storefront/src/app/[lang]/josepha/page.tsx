import { notFound } from "next/navigation"
import Image from "next/image"
import { T } from "@/components/T"
import { getProductByHandle, getProductsByVendor } from "@/lib/shopify"
import { formatMoney } from "@/lib/utils"
import { MESES_MSI, mensualidadMsi } from "@/lib/msi"
import { pageMetadata } from "@/lib/seo"
import { isLocale, type Locale } from "@/lib/i18n/config"
import { fuenteJosepha } from "@/lib/fuente-josepha"
import { CompraJosepha } from "@/components/josepha/CompraJosepha"
import { GaleriaJosepha } from "@/components/josepha/GaleriaJosepha"
import { DescripcionJosepha } from "@/components/josepha/DescripcionJosepha"
import { Revelar } from "@/components/josepha/Revelar"
import { InsigniaDescuento } from "@/components/InsigniaDescuento"
import { SiLaOfertaVive } from "@/components/SiLaOfertaVive"
import type { Product } from "@/lib/shopify/types"

/**
 * Josepha — una página que no se parece al resto del sitio, a propósito.
 *
 * Es la primera landing de colección y sigue la regla que puso el dueño: "no
 * un sistema de identidad, quiero que parezca una página completamente nueva".
 * Por eso NO monta el Header ni el Footer del sitio y no usa ni un token del
 * sistema visual v3: ni la crema, ni la tinta sobre crema, ni Instrument Serif.
 *
 * MANDA EL COLOR, DE BORDE A BORDE. Es el encargo del dueño después de que el
 * primer intento con esta paleta le pareciera "hecha por un principiante", y el
 * diagnóstico de aquello fue claro: se habían repartido los tres colores por
 * función —fondo gris, tinta rosa, caja salmón— y salió un muro gris con una
 * palabra flotando y un rectángulo de color pegado encima. El rectángulo pegado
 * era lo que delataba el trabajo.
 *
 * Aquí no hay ni una caja: cada sección es una FRANJA que llega a los dos
 * bordes de la pantalla. La bota no vive dentro de un recuadro, vive dentro de
 * un campo de color que no se acaba. Los botines van en franjas partidas
 * —mitad salmón con la foto, mitad hueso con el texto— y el lado alterna.
 *
 * Lo que SÍ conserva, porque es la misma tienda: el carrito —el minicarrito lo
 * monta el layout en todas las rutas, también en esta—, los precios por
 * mercado, y la compra sin salir de aquí.
 *
 * EL PRECIO SE PINTA AQUÍ y no con PriceMSI, que es el componente compartido:
 * ese usa la clase .precio del sistema, o sea Instrument Sans, y metía la
 * tipografía del sitio de siempre en la única página que no debe tenerla.
 */

export const revalidate = 60

const TALLER = "Josepha"

/**
 * Montserrat, la que pidió el dueño para esta página. Vive en
 * lib/fuente-josepha.ts porque la comparte con la banda de la portada.
 *
 * Reemplaza a la Josefin que la marca tiene puesta en su metaobjeto de Shopify
 * (campo title_font). Si algún día se quiere volver a la fuente que elige la
 * marca, la función es brandTitleFontClass.
 */

/* ── Los tres campos de color ──────────────────────────────────────────────
 *
 * Los colores los dio el dueño. Cada uno es un CAMPO que llega al borde, no un
 * papel dentro de una maqueta:
 *
 *   ROSA   #E72B5E → la portada y el cierre, enteros. Es el color de la casa,
 *                    y es lo primero y lo último que se ve.
 *   SALMON #F6B5B1 → la mitad donde vive cada bota.
 *   HUESO  #F4F4F4 → la mitad donde vive cada texto. Es el respiro, no el
 *                    protagonista: ése fue el error del intento anterior.
 *
 * LO QUE MANDA SOBRE EL ROSA ES EL TAMAÑO DE LA LETRA. Medido: el blanco sobre
 * #E72B5E da 4.28:1 y la tinta 4.08:1 — los dos se quedan por debajo del 4.5:1
 * que exige el texto normal, y los dos pasan el 3:1 del texto grande. O sea que
 * en las franjas rosas NO PUEDE HABER TEXTO CHICO, ninguno. Por eso hasta el
 * rótulo de arriba va a 20px en negrita, que es el mínimo que cuenta como
 * "grande" (14pt en negrita). No es capricho tipográfico: es la única forma de
 * usar ese rosa como fondo sin dejar texto ilegible.
 */
const ROSA = "#E72B5E"
const SALMON = "#F6B5B1"
/**
 * El hueso, con cuatro puntos de azul menos que el #F4F4F4 del dueño.
 *
 * No es un capricho: es el gris MÁS NEUTRO al que puede llegar el fondo de
 * estudio de las fotos. Multiply solo oscurece, nunca aclara, y el fondo de
 * las fotos es tibio (239.7 de azul), así que para llegar a 244 de azul haría
 * falta un plato de 259.6 y el canal se acaba en 255. Cuatro puntos en un solo
 * canal no se distinguen a ojo; un cuadro warm dentro de un gris frío, sí.
 */
const HUESO = "#F4F4F0"
const TINTA = "#191A19"
const BLANCO = "#FFFFFF"

/* NO HAY MÁS ROSAS QUE EL #E72B5E. Hubo dos variantes suyas —#A11239 para
 * texto y #E51D54 para el botón— y el dueño las cazó: "el color del precio no
 * está en la paleta que te di". Tenía razón, así que se fueron.
 *
 * Se puede prescindir de ellas porque el rosa dejó de usarse como TINTA y pasó
 * a usarse como CAMPO: el precio y el botón son bloques de #E72B5E con el texto
 * en blanco. Sobre el rosa el blanco da 4.28:1 — por debajo del 4.5:1 del texto
 * normal, por encima del 3:1 del grande— así que todo lo que va encima del rosa
 * es letra grande: el precio a 32px+ y el botón a 20px en negrita, que es el
 * mínimo que cuenta como grande (14pt bold). Esa es la regla que sustituye a
 * los tonos inventados.
 *
 * Lo que va sobre el salmón va en tinta: ahí el #E72B5E daría 2.48:1. */

/**
 * PLATO se calcula, y tiene que ser CASI BLANCO. Aquí estuvo el error gordo.
 *
 * El intento anterior puso las fotos sobre un plato salmón (#FBBBBC) para que
 * se fundieran con una franja salmón. Se fundían, sí — y la bota salía teñida
 * de rosa. El dueño lo dijo en cuanto lo vio: "las fotos se ven horribles, como
 * un horrible filtro rosa sobre ellas". Tenía razón, y la causa es aritmética:
 * multiply multiplica CADA píxel por el color del plato, sin distinguir si ese
 * píxel es fondo de estudio o es cuero. Con #FBBBBC la bota conservaba el 98%
 * del rojo pero solo el 73% del verde y el 74% del azul. Eso no es fundir un
 * fondo, es un filtro rosa encima del producto — y en una tienda el cliente
 * tiene que ver el color real de lo que compra: una bota plata no puede
 * llegarle rosa.
 *
 * #F9FCFF deja la bota prácticamente intacta —pierde un 2% de rojo y un 1% de
 * verde, imperceptible— y aun así aterriza el fondo de estudio, medido con
 * sharp en rgb(250.1, 246.5, 239.7), exactamente en el HUESO de la franja. Sin
 * tinte y sin rectángulo.
 *
 * REGLA PARA EL FUTURO: con multiply, el plato solo puede ser casi blanco. Un
 * plato de color no funde un fondo, tiñe el producto entero.
 */
const PLATO = "#F9FCFF"

/* ── La escala ─────────────────────────────────────────────────────────────
 *
 * El dueño pidió letra grande ("las letras son muy pequeñas") y la página se
 * recorre, no se escanea. Pero hay un suelo que no es de gusto: nada que viva
 * sobre el rosa puede bajar de 20px en negrita, o deja de cumplir contraste.
 *
 * Cada valor es clamp(móvil, fluido, escritorio).
 */
const ESCALA = {
  /** El nombre de la casa. Ocupa la portada entera. */
  titulo: "clamp(4rem, 19vw, 14rem)",
  /** Rótulo sobre el rosa: 20px es el mínimo que cuenta como letra grande. */
  rotuloRosa: "clamp(1.25rem, 2vw, 1.5rem)",
  /** La frase de entrada, sobre el rosa. Nunca por debajo de 24px. */
  entrada: "clamp(1.5rem, 3.2vw, 2.25rem)",
  /** El nombre de cada botín. */
  producto: "clamp(2.75rem, 7vw, 4.75rem)",
  /** El precio. Con tres pares al mismo precio, la cifra es argumento. */
  precio: "clamp(2rem, 4.2vw, 2.75rem)",
  /** La frase de cierre, sobre el rosa. */
  cierre: "clamp(2rem, 5.2vw, 3.5rem)",
  /** Rótulos sobre el hueso, donde sí se puede bajar de 20px. */
  rotulo: "clamp(0.8125rem, 1.5vw, 0.9375rem)",
  /** Texto de apoyo: mensualidad, tallas, descripción. */
  apoyo: "clamp(1rem, 1.8vw, 1.125rem)",
} as const

type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props) {
  const { lang } = await params
  const locale = isLocale(lang) ? (lang as Locale) : "es"
  const es = locale === "es"
  return pageMetadata({
    path: "/josepha",
    locale,
    title: es ? "Josepha · Botines para mujer" : "Josepha · Ankle boots for women",
    description: es
      ? "Tres botines para mujer hechos a mano en León, Guanajuato. Tacón de bloque, punta de bota."
      : "Three ankle boots for women, handmade in León, Guanajuato. Block heel, western toe.",
  })
}

export default async function JosephaPage({ params }: Props) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()

  const listado = await getProductsByVendor(TALLER, 24).catch(() => [] as Product[])
  // El listado sale del fragmento de TARJETA, que no trae descripción. Con
  // tres productos sale más barato pedir cada uno completo que engordar el
  // fragmento que usan todas las listas del sitio.
  const productos = (
    await Promise.all(listado.map((p) => getProductByHandle(p.handle).catch(() => p)))
  ).filter((p): p is Product => !!p)

  // Sin productos no hay página: mejor 404 que una landing vacía con el
  // nombre de una casa que sí existe.
  if (productos.length === 0) notFound()

  const fuente = fuenteJosepha.className

  return (
    <div className={`${fuente} min-h-screen`} style={{ backgroundColor: HUESO, color: TINTA }}>
      {/* Sin cabecera y sin enlaces al resto del sitio, a propósito: esta
          página se manda en un anuncio y todo lo que saque de ella es una
          venta menos. Lo único que lleva a otra parte es pagar, y eso va al
          checkout de Shopify. El minicarrito lo monta el layout. */}

      {/* ── Portada: el rosa entero ──────────────────────────────────────── */}
      <section
        className="flex min-h-[88vh] flex-col items-center justify-center px-6 py-24 text-center md:px-12"
        style={{ backgroundColor: ROSA, color: BLANCO }}
      >
        <Revelar className="mb-8 md:mb-12">
          <p
            className="lowercase tracking-[0.42em]"
            style={{ fontSize: ESCALA.rotuloRosa, fontWeight: 600 }}
          >
            <T k="josepha.eyebrow" />
          </p>
        </Revelar>
        {/* EL LOGOTIPO DE LA CASA, no la palabra compuesta en Montserrat.
            Lo pidió el dueño, y además resuelve algo que la tipografía no podía:
            el nombre escrito en una sans cualquiera a tamaño gigante se lee a
            plantilla; el logotipo real es de la marca y no se parece a nada más.

            El archivo de Shopify es un JPEG OPACO con fondo #E1C4C6 (el rosa
            viejo de la marca), así que puesto tal cual sería otra vez un
            rectángulo pegado sobre el campo rosa. public/josepha-logo.png es ese
            mismo logotipo recortado y pasado a BLANCO con fondo transparente,
            conservando el suavizado de los bordes: comprobado, encima del rosa
            las esquinas siguen midiendo rgb(231,43,94).

            El texto sigue existiendo para Google y para quien use lector de
            pantalla — un logotipo en imagen no es un encabezado legible. */}
        {/* El logotipo entra 120ms después del rótulo y la frase 260 después
            que él: tres tiempos, no tres cosas apareciendo juntas. */}
        <Revelar retraso={120} className="w-full">
        <h1 className="w-full">
          <Image
            src="/josepha-logo.png"
            alt="Josepha México"
            width={1076}
            height={286}
            priority
            sizes="(min-width: 768px) 60vw, 86vw"
            className="mx-auto h-auto w-[86vw] max-w-[780px] md:w-[60vw]"
          />
          <span className="sr-only">Josepha</span>
        </h1>
        </Revelar>
        <Revelar retraso={260} className="mt-10 md:mt-14">
          <p
            className="mx-auto max-w-[24ch] leading-[1.35]"
            style={{ fontSize: ESCALA.entrada, fontWeight: 500 }}
          >
            <T k="josepha.lead" />
          </p>
        </Revelar>

        {/* Señal de que la página sigue. En una portada a pantalla completa y
            sin cabecera, nada indica que haya scroll: la línea late despacio y
            lo dice sin escribir "desliza". Decorativa, así que aria-hidden. */}
        <span
          aria-hidden
          className="josepha-pulso mt-16 hidden h-16 w-px md:block"
          style={{ backgroundColor: BLANCO, opacity: 0.55 }}
        />
      </section>

      {/* ── Un botín por franja ──────────────────────────────────────────── */}
      {productos.map((p, i) => {
        // La portada primero y luego las demás, sin repetirla.
        const portada = p.featuredImage ?? p.images?.[0] ?? null
        const fotos = [
          ...(portada ? [portada] : []),
          ...(p.images ?? []).filter((im) => im.url && im.url !== portada?.url),
        ]
        const moneda = p.priceRange.minVariantPrice.currencyCode
        /**
         * EL DESCUENTO TAMBIÉN AQUÍ. Esta página pinta sus precios a mano —no
         * usa PriceMSI, para no meterle la tipografía del resto del sitio—, y
         * por eso se quedó fuera cuando el catálogo entero empezó a enseñar
         * los descuentos (el dueño lo cazó el 2026-11-10: "en la landing de
         * Josepha no se ven los descuentos"). Los tres botines están al 5%.
         *
         * CON LA PALETA DE JOSEPHA, NO CON EL ROJO DE LA CAMPAÑA. Esta página
         * existe para no parecerse al resto del sitio; meterle el #C8102E del
         * la temporada sería justo lo que no debe pasar. El precio que se paga
         * sigue en su bloque de rosa y lo que se añade —el tachado y el
         * ahorro— va en tinta sobre el salmón, donde sí puede haber letra
         * normal.
         *
         * La mensualidad se calcula sobre lo que SE PAGA, no sobre la lista.
         */
        const oferta = p.availableForSale ? (p.oferta ?? null) : null
        const importe = oferta ? String(oferta.paga) : p.priceRange.minVariantPrice.amount
        const porMes = mensualidadMsi(importe, moneda)
        const alDerecho = i % 2 === 0
        return (
          <section key={p.id}>
            {/* Las dos mitades llegan a los bordes y se tocan sin junta: ni
                margen, ni sombra, ni esquina redondeada. Lo que separa una
                mitad de la otra es el propio cambio de color. En móvil se
                apilan, y la franja de la foto sigue siendo de ancho completo. */}
            <div
              className={`relative flex flex-col md:min-h-[92vh] ${
                alDerecho ? "md:flex-row" : "md:flex-row-reverse"
              }`}
            >
              {/* La mitad de la bota, sobre el hueso. La foto se funde con la
                  franja y la bota conserva su color: el plato es casi blanco a
                  propósito. Ver el comentario de PLATO. */}
              <div
                className="flex w-full items-center justify-center px-6 py-14 md:w-[55%] md:px-16 md:py-16"
                style={{ backgroundColor: HUESO }}
              >
                {/* EL ANCHO SE ATA A LA ALTURA DE LA VENTANA, y no es un adorno:
                    al pasar las fotos de 1:1 a 4:5 la franja creció de ~950px a
                    1154 contra una ventana de 900, y esta página está hecha de
                    franjas de pantalla completa — la bota dejaba de caber de un
                    vistazo. Como la foto es 4:5, su ancho es 0.8 de su alto: si
                    se le pone de tope 58vh de alto, el ancho tope es 58vh×0.8.
                    Así la galería se encoge en pantallas bajas en vez de
                    desbordar, y en las altas la limita el 36rem de siempre. */}
                <Revelar className="relative w-full max-w-[min(36rem,calc(58vh*0.8))]">
                  {/* LA ETIQUETA, TAMBIÉN AQUÍ. La pidió el dueño para esta
                      página. Va sobre la foto, como en el catálogo, pero con
                      EL ROSA DE JOSEPHA y no con el rojo de la campaña.

                      Y más grande: 52px en vez de 34. No es capricho de
                      escala — sobre este rosa el blanco da 4.28:1, que solo
                      cumple como TEXTO GRANDE, así que la etiqueta tiene que
                      crecer hasta que también el "−" y el "%" pasen de 18.66px
                      en negrita. A 52 salen a 18.4… y por eso va a 56. */}
                  {oferta && (
                    <SiLaOfertaVive>
                      <span className="absolute left-0 top-0 z-10">
                        <InsigniaDescuento pct={oferta.pct} color={ROSA} alto={56} />
                      </span>
                    </SiLaOfertaVive>
                  )}
                  <GaleriaJosepha
                    imagenes={fotos}
                    titulo={p.title}
                    plato={PLATO}
                    fondo={HUESO}
                    acento={ROSA}
                    tinta={TINTA}
                    prioridad={i === 0}
                  />
                </Revelar>
              </div>

              {/* La mitad del texto, sobre el salmón. Aquí el salmón SÍ es un
                  campo de color: no toca ninguna foto, así que no tiñe nada. */}
              <div
                className={`flex w-full flex-col justify-center px-6 py-16 text-center md:w-[45%] md:px-16 md:py-24 ${
                  alDerecho ? "md:text-left" : "md:text-right"
                }`}
                style={{ backgroundColor: SALMON }}
              >
                {/* El texto entra 140ms después que la foto: primero se ve la
                    bota y luego quién es. Al revés se lee como un pie de foto. */}
                <Revelar retraso={140}>
                {/* ÍNDICE, no cifra gigante. Antes había un "01" enorme en
                    rosa translúcido cruzando el límite de color, y se veía
                    mal por una razón concreta: el nombre se pinta encima y le
                    tapaba la mitad de abajo, así que el número parecía
                    cortado. Medido — la caja estaba entera y ningún ancestro
                    recortaba; lo que lo partía era el propio nombre.

                    Un índice chico dice lo mismo —de tres, éste es el
                    primero— sin pelearse con nada. En tinta y no en rosa:
                    sobre el salmón el #E72B5E da 2.48:1 y a este tamaño sería
                    ilegible. */}
                <p
                  className="mb-3 tracking-[0.34em]"
                  style={{ color: TINTA, fontSize: ESCALA.rotulo, fontWeight: 600 }}
                >
                  {String(i + 1).padStart(2, "0")}
                  <span style={{ opacity: 0.4 }}> / {String(productos.length).padStart(2, "0")}</span>
                </p>
                {/* "La Estephania" pierde el artículo: aquí los nombres son de
                    pila y así se leen como una firma. */}
                {/* EL NOMBRE NO CRUZA EL BORDE DE COLOR, y esto se probó al
                    revés primero. La idea era que invadiera 48px la otra mitad
                    para romper la línea recta del límite, y sobre el papel
                    funcionaba: la tinta da 15.87:1 sobre el hueso y no chocaba
                    con la foto — medido.

                    En pantalla se veía mal por algo que ningún número dice: el
                    borde duro entre el hueso y el salmón pasa por en medio de
                    las letras, y un nombre atravesado por un cambio de color
                    se lee PARTIDO, no superpuesto. El dueño lo describió como
                    "se cortan los nombres con el fondo blanco y el rosa".

                    Un cruce solo funciona si lo que cruza tiene su propio
                    fondo. El texto suelto, no. La profundidad la ponen los
                    revelados escalonados, que sí funcionan. */}
                <h2
                  className={`${fuente} lowercase leading-[0.92]`}
                  style={{
                    fontSize: ESCALA.producto,
                    letterSpacing: "-0.035em",
                    fontWeight: 700,
                  }}
                >
                  {p.title.replace(/^la\s+/i, "")}
                </h2>

                {/* El precio es un BLOQUE de rosa, no texto rosa. Sobre el
                    salmón el #E72B5E daría 2.48:1 y sería ilegible; invertido
                    —rosa de fondo, blanco encima— da 4.28:1, que a este tamaño
                    (32px o más) cumple de sobra. Y de paso la cifra pasa a ser
                    lo más ruidoso de la mitad del texto, que es lo que toca
                    cuando los tres botines cuestan lo mismo: lo que se elige no
                    es el precio, es cuál. */}
                <p
                  className={`mt-6 inline-block leading-none ${
                    alDerecho ? "self-center md:self-start" : "self-center md:self-end"
                  }`}
                  style={{
                    fontSize: ESCALA.precio,
                    fontVariantNumeric: "tabular-nums",
                    fontWeight: 700,
                    color: BLANCO,
                    backgroundColor: ROSA,
                    letterSpacing: "-0.02em",
                    padding: "0.22em 0.42em 0.3em",
                  }}
                >
                  {/* EL CANDADO DEL CIERRE. Esta pagina es de servidor, asi
                      que el precio sale horneado: pasada la fecha de fin
                      seguiria pidiendo el rebajado hasta el siguiente
                      despliegue. Viajan las dos cifras en el HTML y el
                      navegador decide cual se ve. Ver lib/ofertas/caducidad.ts.

                      Hoy ninguna bota de Josepha trae descuento, asi que esto
                      no cambia nada en pantalla; esta puesto para que el dia
                      que vuelvan a tenerlo no haya que acordarse. */}
                  <SiLaOfertaVive
                    enCambio={formatMoney(p.priceRange.minVariantPrice.amount, moneda)}
                  >
                    {formatMoney(importe, moneda)}
                  </SiLaOfertaVive>
                </p>

                {/* El de lista, tachado, y cuánto se baja. Van DEBAJO del
                    bloque y en tinta sobre el salmón: ahí sí puede haber letra
                    normal —la regla de "nada chico" es solo para lo que se
                    posa sobre el rosa—. */}
                {oferta && (
                  <SiLaOfertaVive>
                  <p
                    className={`mt-3 leading-snug ${
                      alDerecho ? "self-center md:self-start" : "self-center md:self-end"
                    }`}
                    style={{ color: TINTA, fontSize: ESCALA.apoyo }}
                  >
                    <span style={{ textDecoration: "line-through", opacity: 0.55 }}>
                      {formatMoney(String(oferta.lista), moneda)}
                    </span>{" "}
                    <span style={{ fontWeight: 700 }}>
                      <T k="oferta.ahorras" /> {formatMoney(String(oferta.ahorro), moneda)}
                    </span>
                  </p>
                  </SiLaOfertaVive>
                )}

                {/* Los meses sin intereses solo existen en México, y lo decide
                    mensualidadMsi por MERCADO y por moneda, nunca por idioma:
                    botasleon.com también se lee en español y ahí se cobra en
                    dólares. */}
                {porMes !== null && (
                  <p
                    className="mt-3 leading-snug"
                    style={{ color: TINTA, fontSize: ESCALA.apoyo }}
                  >
                    {MESES_MSI} <T k="msi.of" /> {formatMoney(porMes, moneda, 2)}
                  </p>
                )}

                <DescripcionJosepha
                  handle={p.handle}
                  textoPlano={p.description ?? ""}
                  color={TINTA}
                  tam={ESCALA.apoyo}
                  alineacion={alDerecho ? "izquierda" : "derecha"}
                />

                {/* Se compra AQUÍ: elegir talla y agregar sin salir de la
                    página. El cajón del carrito se abre solo y confirma. */}
                {p.availableForSale ? (
                  <CompraJosepha
                    product={p}
                    borde={TINTA}
                    relleno={BLANCO}
                    tinta={TINTA}
                    rosa={ROSA}
                    alineacion={alDerecho ? "izquierda" : "derecha"}
                    tamRotulo={ESCALA.rotulo}
                    tamApoyo={ESCALA.apoyo}
                  />
                ) : (
                  <p
                    className="mt-10 lowercase tracking-[0.26em]"
                    style={{ color: TINTA, fontSize: ESCALA.apoyo }}
                  >
                    <T k="josepha.soldOut" />
                  </p>
                )}
                </Revelar>
              </div>
            </div>
          </section>
        )
      })}

      {/* ── Cierre: el rosa otra vez, para cerrar por donde se abrió ─────── */}
      <section
        className="flex min-h-[70vh] flex-col items-center justify-center px-6 py-24 text-center md:px-12"
        style={{ backgroundColor: ROSA, color: BLANCO }}
      >
        <Revelar>
          <p
            className={`${fuente} mx-auto max-w-[20ch] lowercase leading-[1.05]`}
            style={{ fontSize: ESCALA.cierre, fontWeight: 700, letterSpacing: "-0.03em" }}
          >
            <T k="josepha.closing" />
          </p>
        </Revelar>
        <div className="mx-auto mt-16 h-px w-24" style={{ backgroundColor: SALMON }} />
        <Revelar retraso={160} className="mt-12">
          <p
            className="mx-auto max-w-[26ch] leading-[1.4]"
            style={{ fontSize: ESCALA.entrada, fontWeight: 500 }}
          >
            <T k="josepha.oneOf" />
          </p>
        </Revelar>
        {/* Aquí iba "ver las catorce casas", que llevaba a /marcas. De esta
            página no se sale al sitio. */}
      </section>
    </div>
  )
}
