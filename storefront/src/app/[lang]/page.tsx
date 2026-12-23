import { Header } from "@/components/Header"
import { Footer } from "@/components/Footer"
import { HeroPortada } from "@/components/HeroPortada"
import { CategoryShowcase } from "@/components/CategoryShowcase"
import { FAQAccordion } from "@/components/FAQAccordion"
import { LoMasNuevo } from "@/components/LoMasNuevo"
import { Cinturones } from "@/components/Cinturones"
import { Combos } from "@/components/Combos"
import { HechoEnLeonStrip } from "@/components/HechoEnLeonStrip"
import { HomeReviews } from "@/components/HomeReviews"
import { StoreVisitSection } from "@/components/StoreVisitSection"
import { FAQJsonLd } from "@/components/StructuredData"
import { FAQS } from "@/lib/faqs"
import { absoluteUrl } from "@/lib/seo"
import { getChamarras, getHeroSlides, getProductsByStyle, getProductsByTaxonomy, isBoot } from "@/lib/shopify"
import { BandaCatalogo } from "@/components/BandaCatalogo"
import { BotasExoticas } from "@/components/BotasExoticas"
import { RecentlyViewed } from "@/components/RecentlyViewed"
import { BandaJosepha } from "@/components/BandaJosepha"
import { BandaOfertas } from "@/components/BandaOfertas"

// Canonical + hreflang del home POR IDIOMA (las hijas lo hacen vía pageMetadata).
// El title/description los hereda del layout (ya localizados) — no los reescribimos.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>
}) {
  const { lang } = await params
  const path = lang === "en" ? "/en" : "/es"
  return {
    alternates: {
      canonical: absoluteUrl(path),
      languages: {
        "es-US": absoluteUrl("/es"),
        "en-US": absoluteUrl("/en"),
        "x-default": absoluteUrl("/en"),
      },
    },
    openGraph: { url: absoluteUrl(path) },
  }
}

// El home mezcla data que cambia (precios/stock) con secciones editables desde
// el admin. Sin request-time APIs, la página se prerenderiza en build; este
// revalidate evita que precios/stock queden congelados hasta el próximo
// deploy. Consistente con las rutas de catálogo.
export const revalidate = 60

/**
 * Home page (server component, Next.js 16).
 *
 * Orden de la portada — la arquitectura la fijó el dueño (2026-09-17):
 *   1. Header (la barra de avisos va dentro de él, para que salga en todo el sitio)
 *   2. HeroPortada — una sola foto, sin carrusel
 *   2b. RecentlyViewed — "Sigue donde te quedaste". Solo se pinta si el
 *       visitante YA vio botas (localStorage); para quien llega por primera
 *       vez no existe, así que no desplaza nada de lo de abajo.
 *   3. LoMasNuevo — cuatro botas reales en el segundo golpe de vista (×2: hombre, mujer)
 *   4. Combos — ocho de los quince, bota y cinturón en un solo producto. Van
 *       aquí, por encima de Josepha, desde el 2026-12-07: es lo más nuevo y
 *       de lo más caro del catálogo.
 *   5. BandaJosepha — el acceso directo a la colección Josepha. Es la única
 *       franja de la portada con colores que no son los del sitio: lleva los
 *       de su propia página.
 *   6. BotasExoticas — ocho exóticas al azar, sin mirar el sexo
 *   7. Cinturones — los cintos como tarjetas (antes era un banner con una foto)
 *   8. CategoryShowcase — el trío Hombre / Mujer / Outlet
 *   9. HechoEnLeonStrip — la banda de datos (la única banda oscura de la página)
 *  10. HomeReviews — tres reseñas de cinco estrellas
 *  11. StoreVisitSection — la tienda física en León
 *  12. FAQAccordion
 *  13. BandaCatalogo — el catálogo PDF, "hasta el final"
 *  14. Footer
 *
 * AQUÍ HUBO UN BrandGrid, la frase de marca con los logos de los talleres.
 * Se fue el 2026-12-10 con el resto de las marcas.
 *
 * Las FAQ se quedan aquí porque el <FAQJsonLd> de abajo declara esas mismas
 * preguntas: si el acordeón se fuera del home, el JSON-LD tendría que irse con
 * él (datos estructurados sin contenido visible es lo que Google penaliza).
 */
export default async function HomePage() {
  // "Lo más nuevo" son DOS filas, una por género, y cada una necesita su propia
  // consulta: el orden por fecha de alta es GLOBAL, así que un solo batch se
  // llena con lo que se subió último y puede no traer ni una bota de mujer.
  // El tope de 250 es el máximo de la Storefront API y hace falta de verdad —
  // con menos, el género cuyas botas se cargaron antes salía vacío.
  // isBoot es obligatorio: getProductsByTaxonomy no filtra por tipo y un cinto
  // se colaría entre las botas.
  // Las exóticas van COMPLETAS (23 hoy): BotasExoticas elige ocho al azar en
  // el navegador. No se barajan aquí porque Amplify no regenera esta página
  // entre deploys aunque diga revalidate 60 (medido; ver BotasExoticas).
  const [nuevosHombre, nuevosMujer, exoticas, heroSlides, chamarras] = await Promise.all([
    getProductsByTaxonomy("gender", "masculino", 250, { sortKey: "CREATED_AT" })
      .then((ps) => ps.filter(isBoot).slice(0, 4))
      .catch(() => []),
    getProductsByTaxonomy("gender", "femenino", 250, { sortKey: "CREATED_AT" })
      .then((ps) => ps.filter(isBoot).slice(0, 4))
      .catch(() => []),
    getProductsByStyle("exoticas").catch(() => []),
    getHeroSlides().catch(() => []),
    // Las cinco de un golpe: son pocas y caben en una fila de cuatro más una.
    // Si este mercado no las vende, llega vacío y el bloque no se pinta.
    getChamarras(5).catch(() => []),
  ])

  return (
    <>
      <Header />
      <FAQJsonLd items={FAQS} />
      <main id="contenido" tabIndex={-1} className="flex-1">
        <h1 className="sr-only">
          Botas mexicanas hechas en León — vaqueras, clásicas, exóticas y de
          rancho
        </h1>

        {/* LA BANDA DE TEMPORADA, ANTES DE LA FOTO. Durante la campaña es lo
            primero que se ve: cuánto se baja, en cuántos pares y la puerta
            para ir a verlos. Fuera de campaña —o con el interruptor apagado—
            no se pinta y la portada vuelve a empezar por la foto, sin hueco.
            Ver BandaOfertas. */}
        <BandaOfertas />

        <HeroPortada slides={heroSlides} />

        {/* Lo primero después de la foto para quien vuelve: la bota que estaba
            viendo, no el catálogo entero otra vez. Sin historial devuelve
            null.

            SIN AIRE ABAJO, a propósito: cada sección del sitio reserva 96px
            arriba y 96 abajo, y donde dos se tocan eso suma 192 — medido en la
            portada. Debajo de las tarjetas era un hueco que parecía un error.
            Aquí se queda el de arriba y el de abajo lo pone la sección que
            sigue, así la distancia es la misma que entre dos secciones
            cualesquiera. */}
        <RecentlyViewed className="contenedor border-t border-border pt-16 pb-0 md:pt-24" />

        <LoMasNuevo
          products={nuevosHombre}
          titulo="latest.tabMen"
          href="/hombre"
          eyebrow="latest.eyebrow"
          /* LA PAREJA SE ROMPE SI HAY CHAMARRAS EN MEDIO.
             `pareja` pega las dos secciones de novedades para que se lean como
             una sola (la de abajo va con pt-0). Con el bloque de chamarras
             entre ellas —donde lo pidió el dueño: "después de Lo más nuevo
             Hombre"— ese pegado dejaría a Mujer encajada contra las chamarras
             y despegada de lo suyo. Sin chamarras en este mercado, la portada
             queda exactamente como estaba. */
          pareja={chamarras.length === 0 && nuevosMujer.length > 0 ? "arriba" : null}
        />

        {/* CHAMARRAS, entre las novedades de hombre y las de mujer. Es ropa de
            hombre y va pegada a lo de hombre. Sin chamarras en este mercado,
            LoMasNuevo devuelve null y aquí no queda ni un hueco. */}
        <LoMasNuevo
          products={chamarras}
          titulo="home.jackets.title"
          href="/hombre/chamarras"
        />

        <LoMasNuevo
          products={nuevosMujer}
          titulo="latest.tabWomen"
          href="/mujer"
          pareja={chamarras.length === 0 && nuevosHombre.length > 0 ? "abajo" : null}
        />

        {/* LOS COMBOS, ARRIBA DE JOSEPHA. Lo pidió el dueño el 2026-12-07,
            el mismo día que los subió: nacieron entre las exóticas y los
            cintos —un combo es una bota Y un cinto, hacía de puente— y de ahí
            suben a la primera fila después de las novedades. Es producto
            nuevo y caro (de $4,799 a $6,699) que el sitio no había enseñado
            nunca; enterrado seis secciones más abajo no lo veía quien no
            bajaba. Ver components/Combos.tsx. */}
        <Combos />

        {/* EL ACCESO DIRECTO A JOSEPHA, pedido del dueño el 2026-11-10. Nació
            pegado a las novedades de mujer —son botines de mujer— y hoy los
            combos se cuelan entre medias por encargo del dueño; lo que se
            conserva, que era la otra mitad del motivo, es que siga ANTES de
            las exóticas, que son de hombre, para no partir la lectura. Llega a
            los dos bordes y trae los colores de su página: ver BandaJosepha. */}
        <BandaJosepha />

        {/* Ocho exóticas al azar, sin mirar el sexo: pedido del dueño, justo
            después de las novedades por género. */}
        <BotasExoticas pool={exoticas} />

        {/* Los cintos como tarjetas, después de las exóticas. */}
        <Cinturones />

        <CategoryShowcase />

        <HechoEnLeonStrip />

        {/* Prueba social: se rellena en cliente desde Judge.me; si no hay
            reseñas de cinco estrellas, la sección no se pinta. */}
        <HomeReviews />

        {/* Confianza: tienda física en León (dirección + mapa → /visitanos) */}
        <StoreVisitSection />

        <FAQAccordion />

        {/* EL CATÁLOGO, HASTA EL FINAL, por decisión del dueño (2026-09-17).
            Estuvo un tiempo tras las novedades para que no cayera al 95% del
            recorrido; ahora es lo último antes del pie: quien llega hasta aquí
            ya vio todo y el catálogo es el "llévatelo todo" de despedida. */}
        <BandaCatalogo />
      </main>
      <Footer />
    </>
  )
}
