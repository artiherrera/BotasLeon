import { Header } from "@/components/Header"
import { Footer } from "@/components/Footer"
import { T } from "@/components/T"
import { LocalizedLink as Link } from "@/components/LocalizedLink"
import { pageMetadata } from "@/lib/seo"

/**
 * /pago/pendiente — a donde devuelve Mercado Pago despues de pagar.
 *
 * NO DECIDE NADA. Lo que diga esta pagina es cortesia: quien crea el pedido es
 * el webhook, con el estado que le da la API de Mercado Pago. Si alguien abre
 * esta direccion a mano no pasa nada, porque aqui no se crea ni se confirma
 * nada — solo se le dice al cliente en que punto esta.
 *
 * Esa separacion es deliberada: si el pedido dependiera de que el navegador
 * vuelva, bastaria con que el cliente cerrara la pestaña —o pagara en OXXO y
 * se fuera— para perder la venta.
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
  return pageMetadata({ locale: lang, path: "/pago/pendiente", noindex: true, title: "Botas Leon", description: "" })
}

export default function PagoPage() {
  return (
    <>
      <Header />
      <main id="contenido" tabIndex={-1} className="flex-1">
        <div className="contenedor seccion max-w-xl">
          <h1 className="titulo-seccion mb-3">
            <T k="mp.pendienteTitulo" />
          </h1>
          <p className="mb-8">
            <T k="mp.pendienteTexto" />
          </p>
          <Link href="/products" className="btn">
            <T k="mp.volverTienda" />
          </Link>
        </div>
      </main>
      <Footer />
    </>
  )
}
