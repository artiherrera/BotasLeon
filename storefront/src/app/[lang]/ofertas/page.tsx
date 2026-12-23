import { Suspense } from "react"
import { LocalizedLink as Link } from "@/components/LocalizedLink"
import { Header } from "@/components/Header"
import { Footer } from "@/components/Footer"
import { ProductsListing } from "@/components/ProductsListing"
import { CategoryHeader } from "@/components/CategoryHeader"
import { T } from "@/components/T"
import { getProducts, getProductByHandle } from "@/lib/shopify"
import { ProductCard } from "@/components/ProductCard"
import { pageMetadata } from "@/lib/seo"
import { isLocale } from "@/lib/i18n/config"
import { isMX } from "@/lib/market"
import { SiLaOfertaVive } from "@/components/SiLaOfertaVive"
import { DICTIONARY } from "@/lib/i18n/dictionary"
import { descuentoMaximo } from "@/lib/ofertas/datos"
import {
  eventoActual,
  llaveNombreEvento,
  enAntesala,
  DESCUENTO_ANUNCIADO,
  DIA_INICIO,
  DIA_FIN,
  RUTA_OFERTAS,
  COMBO_DE_LA_SEMANA,
  descuentoVisible,
  ROJO_OFERTA,
} from "@/lib/ofertas/config"
import { cierreCampana } from "@/lib/ofertas/fechas"
import { whatsappHref, genericWhatsappMessage } from "@/lib/whatsapp"

/**
 * /ofertas — las botas que traen descuento, con el descuento a la vista.
 *
 * Se llamó /buen-fin durante la campaña de noviembre de 2026, por encargo del
 * dueño. Al desmontarla (2026-11-18) pasó a /ofertas, que es el nombre que no
 * caduca; los enlaces viejos siguen vivos con una redirección permanente.
 *
 * Es el destino del bloque de la portada, de la pestaña del menú y de los
 * anuncios.
 *
 * LA DIRECCIÓN NO CAMBIA CON LA TEMPORADA, aunque el título sí. Una dirección
 * que se llamara /black-friday en diciembre rompería cada enlace compartido,
 * cada anuncio y cada correo que ya salió. El título, en cambio, sigue a la
 * fecha: "Black Friday" del 27 al 29 de noviembre, "Cyber Monday" el lunes 30
 * —la misma rebaja con otro nombre— y "Ofertas" el resto del año, que es la
 * palabra honesta: el descuento sigue ahí, lo que se acabó es el nombre de la
 * campaña. Ver lib/ofertas/config.ts.
 *
 * QUÉ LISTA: las botas que traen `oferta`, o sea aquellas en las que Shopify
 * cobró menos al meterlas a un carrito. No se filtra por precio de
 * comparación —que es como filtra /outlet— porque en esta tienda ese campo
 * está vacío en los 110 productos: /outlet lleva año y medio enseñando "sin
 * ofertas por ahora" mientras 41 botas tenían descuento.
 *
 * SIN CUENTA REGRESIVA. La lleva el cintillo de arriba, que se ve en todas las
 * páginas; repetirla aquí sería contar lo mismo dos veces en la misma
 * pantalla.
 *
 * Si el interruptor está apagado (MOSTRAR_DESCUENTO_EN_SITIO), ningún producto
 * trae oferta, la lista sale vacía y la página lo dice en vez de romperse.
 */

export const revalidate = 60

export default async function BuenFinPage({
  params,
}: {
  params: Promise<{ lang: string }>
}) {
  const { lang } = await params
  const locale = isLocale(lang) ? lang : "es"

  const res = await getProducts({ first: 250, sortKey: "CREATED_AT", reverse: true }).catch(
    () => null
  )
  // Agotadas fuera: el generador ya las salta, pero una bota que no se puede
  // comprar no pinta nada en una página de ofertas.
  const conOferta = (res?.products ?? []).filter((p) => p.oferta && p.availableForSale)

  const antesala = enAntesala()
  const maximo = antesala ? DESCUENTO_ANUNCIADO : descuentoMaximo()
  const evento = eventoActual()

  /**
   * ¿HAY REBAJA DE VERDAD EN ESTA PÁGINA?
   *
   * Campaña viva (ventana + mercado, lo dice `descuentoVisible()`) Y al menos
   * un producto rebajado que se pueda comprar. Lo segundo no se deduce de lo
   * primero: las fechas pueden estar puestas y Shopify no tener un solo
   * descuento encendido — que es exactamente la situación del 2026-12-12,
   * cuando se montó esto.
   */
  const hayRebaja = descuentoVisible() && conOferta.length > 0

  /**
   * EL COMBO DE LA SEMANA, A PRECIO NORMAL.
   *
   * No es una oferta y no sale de `descuentos.json`: es una pieza destacada
   * que el dueño elige por semana (COMBO_DE_LA_SEMANA). Se le quita `oferta` a
   * mano antes de pintarlo, y eso NO es una precaución de adorno: si el
   * generador le encuentra un descuento vivo en Shopify —puede pasar, es un
   * producto como cualquier otro—, la tarjeta sacaría insignia y tachado, y el
   * encargo dice expresamente que va sin ninguna de las dos.
   *
   * SOLO EN MÉXICO, Y NO PORQUE NO EXISTA ALLÁ.
   *
   * Comprobado el 2026-12-13 contra la Storefront API: en contexto US el
   * combo contesta `availableForSale: true` a US$252, así que sin esta
   * condición la .com lo pintaría igual que la .mx. Se apaga porque a los
   * combos les faltan la categoría y el sexo objetivo que la .com necesita
   * para dar tallas en números de Estados Unidos: el cliente en dólares
   * llegaría a una ficha donde la única talla que puede elegir está en
   * numeración mexicana. Mejor no ofrecerlo que ofrecerlo sin poder venderlo.
   * Cuando esos dos metacampos estén puestos, se quita el `isMX` y ya.
   *
   * SOLO SI HAY REBAJA DE VERDAD, que NO es lo mismo que "la campaña está
   * configurada". Lo cacé en el preview: con las fechas puestas y el archivo
   * de precios vacío, la página enseñaba "Combo de la semana" y una fecha de
   * cierre encima de "Próximas ofertas el lunes" — anunciando el plazo de una
   * rebaja que no tenía ni un producto. `hayRebaja` exige las dos cosas:
   * campaña viva (ventana + mercado) y al menos una bota rebajada.
   */
  const combo =
    COMBO_DE_LA_SEMANA && hayRebaja && isMX
      ? await getProductByHandle(COMBO_DE_LA_SEMANA)
          .then((pr) => (pr ? { ...pr, oferta: null } : null))
          .catch(() => null)
      : null

  /**
   * CUÁNDO SE ACABA, EN PALABRAS Y ARRIBA DE TODO.
   *
   * Sale de `SEMANA_FIN` y no de una cadena escrita a mano (ver
   * lib/ofertas/fechas.ts), así que no puede anunciar el cierre de la campaña
   * anterior. Sin rebaja no se pinta, por lo mismo que el combo: una fecha de
   * caducidad sobre una página vacía le dice al cliente que llegó tarde.
   */
  const cierre = hayRebaja ? cierreCampana(locale) : null

  return (
    <>
      <Header />
      <main id="contenido" tabIndex={-1} className="flex-1">
        <div className="contenedor seccion">
          {/* EL TITULAR, CON RECAMBIO PARA CUANDO LA REBAJA MUERA.
              Esta página es de servidor: "Hasta 20% menos" se hornea en el
              build y se quedaría ahí hasta el siguiente despliegue aunque
              Shopify ya hubiera apagado el descuento. Pasada la fecha de fin,
              el cliente cambia al titular de siempre. Las tarjetas de abajo
              vuelven solas a precio de lista por su propio candado. */}
          <SiLaOfertaVive
            enCambio={
              <CategoryHeader
                eyebrow=""
                title={locale === "en" ? "Deals" : "Ofertas"}
                description=""
              />
            }
          >
          <CategoryHeader
            /* FUERA DE CAMPAÑA, SIN EYEBROW. Con una campaña viva el rótulo
               dice "Black Friday" y el título "Hasta 30% menos": dos cosas
               distintas. Sin campaña los dos decían "Ofertas", uno encima del
               otro — y desde que la pestaña del menú es fija (2026-12-12) esta
               es la primera pantalla de quien la toca. */
            eyebrow={
              antesala
                ? "oferta.antesalaTitulo"
                : maximo > 0
                  ? llaveNombreEvento(evento)
                  : ""
            }
            title={
              maximo > 0
                ? `${locale === "en" ? "Up to" : "Hasta"} ${maximo}%${locale === "en" ? " off" : " menos"}`
                : locale === "en"
                  ? "Deals"
                  : "Ofertas"
            }
            description=""
          />
          </SiLaOfertaVive>

          {/* ── CUÁNDO SE ACABA ──────────────────────────────────────────
              Lo pidió el dueño arriba de la página (2026-12-12). Es el dato
              que el cliente no puede deducir de lo que ve: las tarjetas dicen
              cuánto baja cada bota, esto dice hasta cuándo.

              EN EL ROJO DE LA CAMPAÑA Y EN NEGRITA. Como descripción gris del
              encabezado se leía como una aclaración; es una fecha de
              caducidad, y es la razón para comprar esta semana y no la que
              viene.

              El margen negativo lo pega al título: `CategoryHeader` cierra con
              mb-10 y sin esto la fecha quedaba flotando a 40px, más cerca de
              la rejilla que del encabezado al que pertenece. */}
          {cierre && (
            <SiLaOfertaVive>
            <p
              className="-mt-7 mb-10 text-[15px] font-bold uppercase leading-tight tracking-[0.04em]"
              style={{ color: ROJO_OFERTA }}
            >
              <T
                k="semana.termina"
                vars={{
                  dia: cierre.diaSemana,
                  d: String(cierre.dia),
                  mes: cierre.mes,
                }}
              />
            </p>
            </SiLaOfertaVive>
          )}

          {/* ── EL COMBO DE LA SEMANA ────────────────────────────────────
              Va ARRIBA de la rejilla, no al final: en un teléfono, debajo de
              cuarenta tarjetas no lo ve nadie, y el encargo lo pide destacado.
              Ocupa UNA columna de la misma rejilla que el catálogo —no una
              tarjeta a lo ancho— para que se lea como un producto más de la
              casa y no como un anuncio; el hueco a su derecha es lo que lo
              destaca.

              A PRECIO NORMAL y sin insignia: ver la nota de `combo` arriba. */}
          {combo && (
            <section className="mb-12">
              <h2 className="eyebrow mb-3 text-xs text-text-muted">
                <T k="semana.combo" />
              </h2>
              <div className="grid grid-cols-2 gap-x-3 md:grid-cols-4">
                <ProductCard product={combo} singleImage />
              </div>
            </section>
          )}

          {/* ── ANTESALA: el aviso, no una rejilla vacía ──────────────────
              Antes del 13 no hay un solo descuento en Shopify, así que no hay
              nada que listar. Una rejilla vacía con "sin ofertas por ahora" en
              la página a la que apuntan el cintillo y los anuncios sería un
              callejón sin salida; el aviso con las fechas y el WhatsApp, no:
              quien llegó interesado puede apartar su bota hoy mismo. */}
          {antesala && (
            <div className="max-w-2xl border border-border bg-bg-alt p-8 md:p-10">
              <p className="display-s text-text mb-2">
                <T
                  k="oferta.antesalaFechas"
                  vars={{ ini: String(DIA_INICIO), fin: String(DIA_FIN) }}
                />
              </p>
              <p className="cuerpo medida-lectura text-text-muted mb-6">
                <T k="oferta.antesalaAviso" vars={{ ini: String(DIA_INICIO) }} />
              </p>
              {/* Sale del sitio: <a> con rel de seguridad, no el Link interno. */}
              <a
                href={whatsappHref(locale, genericWhatsappMessage(locale))}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-pri"
              >
                <T k="oferta.antesalaWhatsapp" />
              </a>
            </div>
          )}

          {/* SIN "DESCUENTO YA APLICADO, SIN CÓDIGO". Lo quitó el dueño
              (2026-11-10) y tiene razón: cada tarjeta de abajo enseña el
              precio tachado al lado del que se paga, así que la frase explica
              algo que la página ya demuestra. Un letrero que repite lo que se
              ve es ruido. */}

          {antesala ? null : conOferta.length === 0 ? (
            <div className="max-w-2xl border border-border bg-bg-alt p-10">
              {/* FUERA "PRÓXIMAS OFERTAS EL LUNES" (2026-12-23, encargo del
                  dueño). Se puso el 12 de diciembre, cuando la campaña iba de
                  domingo a domingo y el lunes era de verdad el día siguiente.
                  La segunda edición arranca un MARTES, así que la frase había
                  pasado de ser útil a ser mentira — y es la cara de esta
                  página en botasleon.com y entre campañas, o sea la que más
                  gente ve. Vuelve "Sin ofertas por ahora": no promete un día
                  que nadie puede garantizar. */}
              <p className="display-s text-text mb-2">
                <T k="oferta.vacia" />
              </p>
              <p className="cuerpo medida-lectura text-text-muted mb-6">
                <T k="oferta.vaciaSub" />
              </p>
              <Link href="/products" className="btn btn-sec">
                <T k="oferta.verCatalogo" />
              </Link>
            </div>
          ) : (
            // Suspense requerido: ProductsListing usa useSearchParams.
            <Suspense fallback={<div className="min-h-[400px]" />}>
              <ProductsListing products={conOferta} ordenInicial="descuento" />
            </Suspense>
          )}
        </div>
      </main>
      <Footer />
    </>
  )
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const es = lang !== "en"
  const antesala = enAntesala()
  const maximo = antesala ? DESCUENTO_ANUNCIADO : descuentoMaximo()
  const evento = eventoActual()
  /**
   * EL NOMBRE SALE DEL DICCIONARIO, NO DE UN `if` CON LA CAMPAÑA ESCRITA.
   *
   * Decía `evento === "blackfriday" ? "Black Friday" : ...`, y eso quiere decir
   * que al estrenar la campaña siguiente —el 2026-11-30, de Black Friday a
   * Cyber Monday— el `<title>` y la descripción de esta página se habrían
   * quedado anunciando la anterior mientras el resto del sitio ya decía la
   * nueva. Aquí no hay hook ni <T>, porque los metadatos se arman en el
   * servidor, así que se lee el diccionario directo: es la misma entrada que
   * usa el cintillo, no una copia.
   */
  const nombre =
    DICTIONARY[llaveNombreEvento(evento)]?.[es ? "es" : "en"] ?? (es ? "Ofertas" : "Deals")
  /**
   * SIN NADA QUE ENSEÑAR, QUE NO SE INDEXE.
   *
   * En botasleon.com esta página está vacía y lo estará mientras Shopify no
   * tenga descuentos para el mercado de Estados Unidos (medido el 2026-11-10:
   * cero de 94 productos — todos los descuentos automáticos están limitados a
   * México). Una página indexada que solo dice "sin ofertas por ahora" es una
   * mala puerta de entrada desde Google. En cuanto haya una oferta —o empiece
   * la antesala de una campaña— vuelve a indexarse sola.
   */
  const vacia = !antesala && maximo <= 0

  return pageMetadata({
    locale: lang,
    path: RUTA_OFERTAS,
    noindex: vacia,
    title: maximo > 0 ? `${nombre} — ${es ? "hasta" : "up to"} ${maximo}%` : nombre,
    description: es
      ? `Botas con descuento ya aplicado, sin código. ${maximo > 0 ? `Hasta ${maximo}% menos.` : ""}`.trim()
      : `Boots with the discount already applied, no code needed. ${maximo > 0 ? `Up to ${maximo}% off.` : ""}`.trim(),
  })
}
