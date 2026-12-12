import { Suspense } from "react"
import { LocalizedLink as Link } from "@/components/LocalizedLink"
import { Header } from "@/components/Header"
import { Footer } from "@/components/Footer"
import { ProductsListing } from "@/components/ProductsListing"
import { CategoryHeader } from "@/components/CategoryHeader"
import { T } from "@/components/T"
import { getProducts } from "@/lib/shopify"
import { pageMetadata } from "@/lib/seo"
import { isLocale } from "@/lib/i18n/config"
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
} from "@/lib/ofertas/config"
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

  return (
    <>
      <Header />
      <main id="contenido" tabIndex={-1} className="flex-1">
        <div className="contenedor seccion">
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
