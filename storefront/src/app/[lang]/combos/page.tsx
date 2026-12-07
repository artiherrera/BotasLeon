import { Suspense } from "react"
import { notFound } from "next/navigation"
import { Header } from "@/components/Header"
import { Footer } from "@/components/Footer"
import { ProductsListing } from "@/components/ProductsListing"
import { CategoryHeader } from "@/components/CategoryHeader"
import { getCombos } from "@/lib/shopify"
import { pageMetadata } from "@/lib/seo"

/**
 * /combos — la bota y su cinturón, en un solo producto.
 *
 * EL DUEÑO LA PIDIÓ DOS VECES Y NO ES LA MISMA PÁGINA. La de septiembre
 * ("Arma tu combo", se quitó el 2026-12-01) no vendía nada propio: era un
 * armador que juntaba una bota del catálogo con un cinto del catálogo y dejaba
 * que el descuento automático de Shopify hiciera la cuenta en el carrito. Esta
 * vende PRODUCTOS DE VERDAD: el 2026-12-07 el dueño subió quince combos, cada
 * uno con su foto, su precio y sus dos tallas, y lo que hace esta página es
 * enseñarlos. Por eso no hay armador ni descuento que anunciar, y por eso es
 * una rejilla con filtros y no una página escrita a mano: cada combo que suba
 * o quite aparece y desaparece aquí sin tocar código.
 *
 * NO PROMETE AHORRO, Y ES A PROPÓSITO. Los quince llegaron sin precio de
 * comparación, así que el sitio no tiene con qué probar que un combo cuesta
 * menos que las dos piezas por separado. Mientras siga así, aquí no se escribe
 * "ahorras": se dice lo que se puede comprobar —una piel, dos piezas, un
 * pedido—. Si el dueño pone el precio de comparación en Shopify, la tarjeta
 * enseña el tachado y el porcentaje sola, como cualquier otra del catálogo.
 *
 * 404 CUANDO NO HAY COMBOS, que hoy es el caso de botasleon.com: los quince
 * están solo en el catálogo mexicano (medido contra la Storefront API el
 * 2026-12-07; en contexto US la consulta devuelve cero). Un 404 es más honesto
 * que una página en blanco esperando producto, y Google saca la dirección del
 * índice en vez de indexar un hueco. Si mañana los suma al mercado en dólares,
 * la página y su pestaña del menú aparecen con el siguiente despliegue sin que
 * nadie toque código. Ver `hayCombos` en lib/shopify.
 */

export const revalidate = 60

export default async function CombosPage() {
  const combos = await getCombos()

  // Sin combos no hay sección. Ver el porqué arriba.
  if (combos.length === 0) notFound()

  return (
    <>
      <Header />
      <main id="contenido" tabIndex={-1} className="flex-1">
        <div className="contenedor seccion">
          <CategoryHeader
            eyebrow="combos.eyebrow"
            title="combos.titulo"
            description="combos.intro"
          />

          <Suspense fallback={<div className="min-h-[400px]" />}>
            {/* Un combo no se cuenta en pares: lleva un par Y un cinturón. */}
            <ProductsListing products={combos} unidad="combos" />
          </Suspense>
        </div>
      </main>
      <Footer />
    </>
  )
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  return pageMetadata({
    locale: lang,
    path: "/combos",
    title: "Combos — bota y cinturón de la misma piel",
    description:
      "Botas con su cinturón a juego, hechas a mano en León. Eliges tu talla de bota y tu talla de cinturón, y las dos piezas llegan en un solo pedido.",
  })
}
