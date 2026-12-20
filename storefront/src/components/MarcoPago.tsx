import Image from "next/image"
import { LocalizedLink as Link } from "@/components/LocalizedLink"
import { T } from "@/components/T"

/**
 * El marco de la pantalla de pago: una cabecera delgada y un pie de una línea.
 *
 * ── POR QUÉ NO LLEVA LA CABECERA DEL SITIO ───────────────────────────────
 *
 * Porque esta pantalla tiene UN trabajo y la del sitio trae nueve salidas. Si
 * se mira la captura de la versión anterior se entiende sin discutir: encima
 * del formulario había una banda roja gritando «OFERTAS DE LA SEMANA −20%»,
 * siete menús, un buscador, y al pie cuatro columnas con veinte enlaces más.
 * Un comprador con la cartera en la mano y veinte puertas alrededor.
 *
 * Aquí quedan tres cosas y las tres sirven para pagar: la marca —que dice en
 * qué tienda estás—, la vuelta al carrito —que es la única marcha atrás
 * legítima— y el candado. Nada más. Es lo que hacen todas las cajas serias,
 * la de Shopify incluida, y no es estética: cada enlace de más en una pantalla
 * de pago es una venta que se va a mirar otra cosa.
 *
 * El pie se queda en una línea con lo que la ley y la confianza piden —quién
 * cobra, términos, privacidad— y un WhatsApp, que es la única salida que SUMA:
 * quien duda a mitad del pago pregunta en vez de cerrar.
 */

function Candado() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  )
}

export function CabeceraPago() {
  return (
    <header className="border-b border-border bg-bg">
      <div className="contenedor flex h-16 items-center justify-between gap-4">
        {/* La marca lleva al CARRITO, no a la portada. Es la marcha atrás que
            esta pantalla admite: revisar lo que llevas. La portada, desde
            aquí, es abandonar la compra. */}
        <Link
          href="/cart"
          className="block shrink-0 transition-opacity duration-[180ms] hover:opacity-80"
        >
          <Image
            src="/logo_botasleon.png"
            alt="Botas León"
            width={800}
            height={220}
            loading="eager"
            className="h-[22px] w-auto md:h-[26px]"
          />
        </Link>

        <span className="nota inline-flex items-center gap-1.5 text-text">
          <Candado />
          <T k="mp.pagoSeguro" />
        </span>
      </div>
    </header>
  )
}

export function PieDePago({ whatsapp }: { whatsapp: string }) {
  return (
    <footer className="border-t border-border bg-bg">
      <div className="contenedor flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-5">
        <p className="nota">
          <T k="mp.pieCobro" />
        </p>
        <nav className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href="/terminos" className="nota underline underline-offset-4 hover:text-text">
            <T k="company.terms" />
          </Link>
          <Link href="/privacidad" className="nota underline underline-offset-4 hover:text-text">
            <T k="company.privacy" />
          </Link>
          <a
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="nota underline underline-offset-4 hover:text-text"
          >
            <T k="mp.dudas" />
          </a>
        </nav>
      </div>
    </footer>
  )
}
