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
export const dynamic = "force-dynamic"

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
