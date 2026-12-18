import { Header } from "@/components/Header"
import { Footer } from "@/components/Footer"
import { T } from "@/components/T"
import { FormularioMercadoPago } from "@/components/FormularioMercadoPago"
import { MP_ACTIVO } from "@/lib/mercadopago/config"
import { LocalizedLink as Link } from "@/components/LocalizedLink"
import { pageMetadata } from "@/lib/seo"

/**
 * /pago/datos — la dirección de envío, antes de ir a Mercado Pago.
 *
 * NOINDEX. Es un paso de compra, no una página de catálogo: no tiene nada que
 * hacer en Google y aparecer ahí solo traería gente a un formulario sin
 * carrito detrás.
 *
 * Si el cobro por Mercado Pago no está encendido, esta página no inventa nada:
 * dice que no está disponible y manda de vuelta al carrito, que es donde sí
 * se puede pagar.
 */
/**
 * ESTATICA A PROPOSITO, y esto costo un 500 en produccion el 2026-12-18.
 *
 * Con `force-dynamic` la pagina se renderiza en el Lambda, y alli el cliente
 * de Shopify revienta al evaluarse: "Missing env: SHOPIFY_STORE_DOMAIN". Las
 * variables de Amplify existen al COMPILAR y NO llegan al servidor en tiempo
 * de ejecucion — medido, no supuesto.
 *
 * Y dinamica no hace falta: aqui nada depende de la peticion. El formulario
 * es de cliente y el interruptor se resuelve al compilar. El layout ya
 * pre-genera `es` y `en` con generateStaticParams.
 */

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  return pageMetadata({
    locale: lang,
    path: "/pago/datos",
    noindex: true,
    title: lang === "en" ? "Shipping details" : "Datos de envío",
    description: "",
  })
}

export default function PagoDatosPage() {
  return (
    <>
      <Header />
      <main id="contenido" tabIndex={-1} className="flex-1">
        {/* Ancho de catalogo, no de articulo: aqui caben dos columnas —el
            formulario y el resumen del pedido— y con max-w-xl el resumen se
            ahogaba debajo. */}
        <div className="contenedor seccion">
          <div className="mb-8 max-w-xl">
            {/* El paso, arriba de todo. Saber cuanto falta es la diferencia
                entre llenar nueve campos y abandonar en el cuarto. */}
            <p className="eyebrow mb-2 text-text-muted">
              <T k="mp.paso" /> · <T k="mp.pasoNota" />
            </p>
            <h1 className="display-m">
              <T k="mp.datosTitulo" />
            </h1>
          </div>
          {MP_ACTIVO ? (
            <FormularioMercadoPago />
          ) : (
            <div className="max-w-xl">
              <p className="nota mb-6">
                <T k="mp.falloGenerico" />
              </p>
              <Link href="/cart" className="btn">
                <T k="mp.volverCarrito" />
              </Link>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  )
}
