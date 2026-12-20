import { CabeceraPago, PieDePago } from "@/components/MarcoPago"
import { T } from "@/components/T"
import { FormularioMercadoPago } from "@/components/FormularioMercadoPago"
import { MP_ACTIVO } from "@/lib/mercadopago/config"
import { LocalizedLink as Link } from "@/components/LocalizedLink"
import { pageMetadata } from "@/lib/seo"
import { whatsappHref } from "@/lib/whatsapp"
import type { Locale } from "@/lib/i18n/config"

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

export default async function PagoDatosPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  return (
    <>
      <CabeceraPago />
      {/* LA PAGINA VA EN BEIGE Y LOS PANELES EN CREMA, al reves que el resto
          del sitio. Es el truco mas viejo de una caja y el que mas trabaja:
          sobre un fondo tenido, las dos tarjetas —el formulario y el resumen—
          se leen como dos objetos puestos encima, no como texto suelto en una
          pagina. Antes el resumen tenia tarjeta y el formulario no, y la
          pantalla se veia partida por la mitad y sin terminar. */}
      <main id="contenido" tabIndex={-1} className="flex-1 bg-bg-alt">
        <div className="contenedor py-8 lg:py-12">
          <div className="mb-6 lg:mb-8">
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
            <div className="max-w-xl border border-border bg-bg p-6">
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
      <PieDePago whatsapp={whatsappHref(lang as Locale)} />
    </>
  )
}
