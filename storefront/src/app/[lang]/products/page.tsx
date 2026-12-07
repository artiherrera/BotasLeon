import { Suspense } from "react"
import { Header } from "@/components/Header"
import { Footer } from "@/components/Footer"
import { ProductsListing } from "@/components/ProductsListing"
import { CategoryHeader } from "@/components/CategoryHeader"
import { CatalogButton } from "@/components/CatalogButton"
import { RecentlyViewed } from "@/components/RecentlyViewed"
import { getProducts, COMBO_PRODUCT_TYPE } from "@/lib/shopify"
import type { Product, PageInfo } from "@/lib/shopify/types"
import { pageMetadata } from "@/lib/seo"

/**
 * Listing global de productos. Server fetcha el primer batch → pasa a
 * ProductsListing (client) que maneja filtros + "Cargar más" (cursor
 * pagination) llamando a Shopify directo. Página estática con
 * revalidate de 60s.
 *
 * Initial first=48; siguientes batches via loadMoreProducts. Eran 24, que con
 * cinco por fila son menos de cinco filas antes de topar con "Cargar más".
 * Las fotos de abajo del pliegue son lazy, así que el LCP no las espera.
 */
export const revalidate = 60

/**
 * LOS COMBOS NO ENTRAN AQUÍ. Lo decidió el dueño el 2026-12-07, el mismo día
 * que subió los quince: esta página se titula "Todas las botas" y un combo es
 * una bota Y un cinturón. Y hay una razón práctica además de la honesta: el
 * orden es "lo más nuevo primero", así que sin este filtro los quince combos
 * ocupaban las quince primeras tarjetas del catálogo y enterraban las botas
 * recién subidas, que son las que se anuncian.
 *
 * SIGUEN ENCONTRÁNDOSE: tienen su sección en /combos, su ficha propia, y la
 * búsqueda del sitio no los filtra.
 *
 * LA NEGACIÓN LA RESUELVE SHOPIFY, no un filtro en JS, y por dos motivos: así
 * las 48 tarjetas de la primera carga son 48 botas de verdad (filtrando aquí
 * serían 33), y así "Cargar más" puede repetir la MISMA consulta —se le pasa a
 * ProductsListing— en vez de ir trayendo combos que habría que descartar
 * página por página. Comprobado contra la Storefront API el 2026-12-07.
 */
const SIN_COMBOS = `-product_type:${COMBO_PRODUCT_TYPE}`

export default async function ProductsPage() {
  let products: Product[] = []
  let pageInfo: PageInfo | undefined
  let fetchError: string | null = null
  try {
    // LO MÁS NUEVO PRIMERO, no "lo más vendido".
    // Shopify ordena por ventas, y en esta tienda las ventas todavía no dicen
    // nada: el orden que salía no se parecía a ninguna realidad del negocio
    // —lo dijo el dueño— y además enterraba las botas recién subidas, que son
    // las que se anuncian. `reverse` es obligatorio: CREATED_AT sin él
    // devuelve las más viejas primero. Misma convención que usa
    // getProductsByTaxonomy para "Lo más nuevo" de la portada.
    const res = await getProducts({
      first: 48,
      sortKey: "CREATED_AT",
      reverse: true,
      query: SIN_COMBOS,
    })
    products = res.products
    pageInfo = res.pageInfo
  } catch (e) {
    fetchError = e instanceof Error ? e.message : String(e)
  }

  return (
    <>
      <Header />
      <main id="contenido" tabIndex={-1} className="flex-1">
        {/* Aire de arriba recortado a propósito: `seccion` reserva 96px para
            separar secciones entre sí, y aquí arriba no hay ninguna sección,
            hay un borde de pantalla. El de abajo se queda como en el resto del
            sitio. */}
        <div className="contenedor pt-8 pb-16 md:pt-10 md:pb-24">
          {/* Sin llaves de diccionario todavía (cat.all.*): CategoryHeader
              traduce con t(), que devuelve la cadena tal cual cuando no es una
              llave conocida, así que el texto sale igual que antes. */}
          <CategoryHeader
            compacto
            eyebrow="Catálogo"
            title="Todas las botas"
            description="Curadas directamente de los talleres de León. Cada par verificado en cuero, costuras y construcción antes de llegar a tu puerta."
          >
            {/* El visor del catálogo deja de ser el botón sólido que competía
                con las botas, pero NO desaparece: en terciario, y ahora al
                lado del título en vez de en su propio renglón. El pie enlaza
                el PDF directo, que Chrome/Android y los navegadores de IG y FB
                DESCARGAN en vez de abrir; este visor HTML es el que abre en
                todos, y sin este enlace se quedaba sin una sola puerta de
                entrada en el sitio. */}
            <CatalogButton className="btn-ter min-h-11 shrink-0" />
          </CategoryHeader>

          {fetchError ? (
            <div className="border border-red-300 bg-red-50 text-red-900 p-6">
              <p className="cuerpo font-medium mb-2">Error al cargar productos</p>
              <p className="text-sm font-mono break-all">{fetchError}</p>
            </div>
          ) : (
            <Suspense fallback={<div className="min-h-[400px]" />}>
              <ProductsListing
                products={products}
                initialPageInfo={pageInfo}
                consulta={SIN_COMBOS}
              />
            </Suspense>
          )}
        </div>

        {/* Al PIE del catálogo, no arriba: arriba empujaría las botas hacia
            abajo, que es justo lo que se vino a arreglar. Quien llega al final
            de la lista sin decidirse es exactamente quien quiere volver a lo
            que ya vio. */}
        <RecentlyViewed />
      </main>
      <Footer />
    </>
  )
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  return pageMetadata({
    locale: lang,
  path: "/products",
  title: "Todas las botas",
  description:
    "Catálogo completo de botas mexicanas — vaqueras, clásicas, exóticas y de rancho. Filtra por marca, talla, color y material.",
  })
}
