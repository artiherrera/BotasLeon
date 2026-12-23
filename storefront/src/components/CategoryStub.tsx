import { Suspense } from "react"
import { LocalizedLink as Link } from "@/components/LocalizedLink"
import { Header } from "./Header"
import { Footer } from "./Footer"
import { ProductsListing } from "./ProductsListing"
import { CategoryHeader } from "./CategoryHeader"
import { getProductsByTaxonomy } from "@/lib/shopify"

/**
 * CategoryStub — página de categoría.
 *
 * Filtra productos por metafield de taxonomía Shopify (target-gender o
 * age-group) dereferenciado a handle. No requiere colecciones manuales:
 * el admin solo necesita marcar el metacampo correcto en cada producto
 * (lo que ya hace al subir un producto con categoría "Boots").
 *
 * Si no hay productos que coincidan, empty state limpio (no muestra
 * productos de otras categorías como antes).
 */

type Props = {
  eyebrow: string
  title: string
  description: string
  // Tipo de taxonomía a filtrar
  taxonomyKey: "gender" | "age"
  // Handle del metaobject Shopify (ej. "femenino", "masculino", "adultos", "ninos")
  taxonomyHandle: string
  // Hint humano de qué configurar si la página queda vacía
  configHint: string
  // Estilo pre-aplicado (ej. "vaqueras") cuando esta página corresponde
  // a una sub-ruta /hombre/vaqueras. ProductsListing lo usa como filtro
  // inicial server-driven, sin depender del query-string.
  initialStyle?: string
  /**
   * Traer también las chamarras. SOLO lo pide /hombre y su sub-ruta
   * /hombre/chamarras: es la única rejilla de género que mezcla calzado y
   * ropa. Sin esto, `getProductsByTaxonomy` las deja fuera por no ser botas.
   */
  conChamarras?: boolean
}

export async function CategoryStub({
  eyebrow,
  title,
  description,
  taxonomyKey,
  taxonomyHandle,
  configHint,
  initialStyle,
  conChamarras,
}: Props) {
  // Lo más nuevo primero, igual que el catálogo: el orden por ventas de
  // Shopify no refleja nada real en esta tienda y escondía las botas recién
  // subidas. getProductsByTaxonomy invierte solo cuando el orden es por fecha.
  const products = await getProductsByTaxonomy(taxonomyKey, taxonomyHandle, undefined, {
    sortKey: "CREATED_AT",
    conChamarras,
  })

  return (
    <>
      <Header />
      <main id="contenido" tabIndex={-1} className="flex-1">
        <div className="contenedor seccion">
          <CategoryHeader eyebrow={eyebrow} title={title} description={description} />

          {products.length === 0 ? (
            <EmptyState configHint={configHint} />
          ) : (
            // Suspense requerido: ProductsListing usa useSearchParams,
            // y sin boundary Next falla el build estático con
            // "Missing Suspense boundary with useSearchParams".
            <Suspense fallback={<div className="min-h-[400px]" />}>
              <ProductsListing products={products} initialStyle={initialStyle} />
            </Suspense>
          )}
        </div>
      </main>
      <Footer />
    </>
  )
}

function EmptyState({ configHint }: { configHint: string }) {
  return (
    <div className="border border-border bg-bg-alt p-10 max-w-2xl">
      <p className="eyebrow text-xs text-text-muted mb-2">Aún sin productos</p>
      <h2 className="display-s text-text mb-3">
        Sección en construcción
      </h2>
      <p className="cuerpo medida-lectura text-text-muted mb-5">
        Estamos cargando primeras botas. Mientras tanto, explora el resto
        del catálogo.
      </p>
      {process.env.NODE_ENV === "development" && (
        <details className="cuerpo text-text-muted">
          <summary className="cursor-pointer font-medium">
            Detalles técnicos para el admin
          </summary>
          <div className="mt-3">
            <p>
              Esta categoría muestra productos que tienen {configHint}.
              Si un producto debería aparecer aquí pero no lo hace, verifica
              que tenga el metacampo correcto en Shopify admin.
            </p>
          </div>
        </details>
      )}
      <div className="mt-6">
        <Link
          href="/products"
          className="btn btn-sec"
        >
          Ver catálogo completo →
        </Link>
      </div>
    </div>
  )
}
