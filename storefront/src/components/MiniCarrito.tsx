"use client"

import { usePathname } from "next/navigation"
import { LocalizedLink as Link } from "@/components/LocalizedLink"
import { useCart } from "@/components/CartProvider"
import { useMercadoPagoPublico } from "@/lib/mercadopago/contexto"
import { LogoMercadoPago } from "@/components/LogoMercadoPago"
import { useT } from "@/lib/i18n/context"
import { formatMoney } from "@/lib/utils"
import { checkoutHref } from "@/lib/checkout"
import { withDiscount } from "@/lib/discount/client"
import { missingSizeLines } from "@/lib/cart/line-size"
import { track } from "@/lib/klaviyo/client"
import { gaEvent } from "@/lib/ga/events"
import { useAltoTeaserKlaviyo } from "@/lib/klaviyo/teaser"

/**
 * MiniCarrito — el carrito siempre a un toque, en cualquier página.
 *
 * Aparece en cuanto hay algo agregado y el cajón está cerrado. Antes, fuera
 * de la ficha, la única puerta al carrito era el ícono del navbar; quien
 * seguía viendo botas tenía que acordarse de él.
 *
 * Móvil: barra pegada abajo. Escritorio: pastilla flotante abajo a la derecha.
 *
 * Se esconde donde estorba o sobra:
 *  - en /cart (la página ES el carrito) y en las herramientas internas;
 *  - en la ficha, solo en móvil y SOLO donde esa barra siga existiendo: ahí
 *    vive la barra de "Comprar ahora", y dos barras encimadas en un iPhone es
 *    peor que ninguna. En escritorio la ficha no tiene barra, así que la
 *    pastilla sí se muestra.
 *
 *    Donde Mercado Pago cobra, esa barra se quita en cuanto hay algo en el
 *    carrito (ver ProductOptions: `barraCedeAlCarrito`) y esta ocupa su
 *    lugar. Es justo lo que faltaba: la barra de antes decía "Comprar ahora"
 *    e ignoraba el carrito; esta dice cuántas botas hay y cuánto son.
 *
 * "Pagar" respeta la misma regla que el cajón (ver CartDrawer): si hay un par
 * sin talla no manda al checkout, abre el cajón para que la elija.
 */
export function MiniCarrito() {
  const { cart, ready, itemCount, isOpen, openCart } = useCart()
  // Ver contexto.tsx: con credenciales de prueba el botón de Mercado Pago no
  // se le pinta al público, así que esta barra no debe reacomodarse por él.
  const mpCobra = useMercadoPagoPublico()
  const t = useT()
  const pathname = usePathname() ?? ""
  // El teaser de Klaviyo se pega abajo con z-index 90000 y tapaba esta barra
  // entera, botón de Pagar incluido. Se mide y la barra se sube por encima.
  const altoTeaser = useAltoTeaserKlaviyo()
  // Misma limpieza de prefijo de idioma que hace el contexto i18n.
  const ruta = pathname.replace(/^\/(es|en)(?=\/|$)/, "") || "/"

  if (!ready || !cart || itemCount === 0 || isOpen) return null
  /* Fuera del carrito, de las herramientas internas y de TODO /pago.
   *
   * Lo de /pago se añadio el 2026-12-18 al ver la pantalla terminada: el
   * formulario de envio salia con DOS botones que decian "Pagar" —el suyo y
   * el de esta barra— y encima el de la barra iba al checkout de Shopify, o
   * sea a otra caja distinta. Dos caminos a pagar en la misma pantalla no es
   * una opcion de mas: es una duda. */
  if (
    ruta === "/cart" ||
    ruta.startsWith("/pago") ||
    ruta.startsWith("/notas") ||
    ruta.startsWith("/cotizador")
  )
    return null

  // En la ficha la barra pegajosa de "Comprar ahora" solo sigue viva donde
  // Mercado Pago no cobra; donde sí, esta pastilla toma su lugar en el móvil.
  // La barra pegajosa de "Comprar ahora" solo le estorba a esta donde sigue
  // viva, que es donde Mercado Pago no cobra.
  const chocaConLaBarraDeLaFicha = ruta.startsWith("/products/") && !mpCobra
  const sinTalla = missingSizeLines(cart).length > 0
  const total = formatMoney(cart.cost.totalAmount.amount, cart.cost.totalAmount.currencyCode)
  const cuenta = `${itemCount} ${itemCount === 1 ? t("minicart.item") : t("minicart.items")}`
  const pagarHref = withDiscount(checkoutHref(cart.checkoutUrl))

  // Mismos eventos que "Pagar" desde el cajón (CartDrawer.handleCheckoutClick),
  // para que Klaviyo y GA vean este checkout como cualquier otro.
  const rastrearPago = () => {
    const subtotal = parseFloat(cart.cost.subtotalAmount.amount)
    const moneda = cart.cost.subtotalAmount.currencyCode
    track("Started Checkout", {
      $value: subtotal,
      currency: moneda,
      ItemCount: cart.totalQuantity,
      items: cart.lines.map((l) => ({
        ProductName: l.merchandise.product.title,
        ItemId: l.merchandise.id,
        Quantity: l.quantity,
        Price: parseFloat(l.cost.totalAmount.amount),
        ProductCategories: [],
        ProductURL: `/products/${l.merchandise.product.handle}`,
      })),
      CheckoutURL: cart.checkoutUrl,
    })
    gaEvent("begin_checkout", {
      currency: moneda,
      value: subtotal,
      items: cart.lines.map((l) => ({
        item_id: l.merchandise.product.handle,
        item_name: l.merchandise.product.title,
        price: parseFloat(l.merchandise.price.amount),
        quantity: l.quantity,
      })),
    })
  }


  /* DOS RENGLONES CUANDO HAY DOS CAJAS.
   *
   * El dueño lo pidió así: «quiero que el carrito tenga dos opciones, pagar
   * normal o con Mercado Pago». Con las dos y "Ver carrito", un renglón pide
   * unos 500px y el teléfono da 390: lo que se encogía era el único de los
   * tres que no tiene ancho propio, el total, que salía "1 artículo · $…".
   * La barra perdía justo el dato por el que existe.
   *
   * Partida: arriba qué llevas y cuánto es, con la vuelta al carrito; abajo
   * las dos cajas, una al lado de otra. En escritorio igual —la pastilla
   * flota y puede ser más alta—. Donde no hay Mercado Pago (el sitio en
   * dólares) queda exactamente como estaba, en un renglón, que ahí cabía. */
  const dosRenglones = mpCobra

  /** Las dos cajas. Mercado Pago en tinta y la de siempre en contorno: en
   *  México es la que el dueño quiere primero, pero las dos se ven y las dos
   *  se tocan. Ninguna se esconde. */
  const dosCajas = (
    <>
      <a
        href={pagarHref}
        onClick={rastrearPago}
        className="btn btn-sec h-12 flex-1 whitespace-nowrap px-3"
      >
        {t("cart.checkout")}
      </a>
      <Link
        href="/pago/datos"
        /* Pestaña nueva y cajón cerrado, igual que el botón del cajón y por
           el mismo motivo (ver BotonMercadoPago). */
        target="_blank"
        rel="noopener"
        className="btn h-12 flex-[1.45] whitespace-nowrap px-3"
      >
        <LogoMercadoPago className="h-[14px] w-[21px]" />
        {t("mp.botonCorto")}
      </Link>
    </>
  )

  return (
    <div
      role="region"
      aria-label={t("minicart.label")}
      data-minicarrito
      className={`${chocaConLaBarraDeLaFicha ? "hidden md:flex" : "flex"} ${
        dosRenglones
          ? "flex-col items-stretch gap-2.5 md:w-[23rem]"
          : "items-center gap-3"
      } fixed z-40 bg-bg/95 backdrop-blur-xl border-border shadow-[0_-8px_24px_rgba(0,0,0,0.08)]
        inset-x-0 bottom-[calc(var(--barra-inferior)+var(--kl-teaser,0px))] border-t px-4 py-3
        md:inset-x-auto md:right-6 md:bottom-[calc(1.5rem+var(--kl-teaser,0px))] md:border md:px-5 md:py-3`}
      style={
        {
          paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
          "--kl-teaser": altoTeaser ? `${altoTeaser}px` : undefined,
        } as React.CSSProperties
      }
    >
      {/* `contents` deja el icono y el texto justo donde estaban en el
          renglón único: sin Mercado Pago, el HTML que llega al navegador es
          el mismo de antes. */}
      <div className={dosRenglones ? "flex min-w-0 items-center gap-3" : "contents"}>
        <span className="w-5 h-5 shrink-0 text-text" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
            <path d="M3 6h18" />
            <path d="M16 10a4 4 0 0 1-8 0" />
          </svg>
        </span>
        <div className="flex-1 min-w-0 md:flex-none">
          <p className="text-sm font-medium text-text leading-tight truncate">
            {cuenta} · {total}
          </p>
        </div>
        {/* Con dos cajas abajo, "Ver carrito" sube aquí como enlace: tres
            botones en el renglón de abajo no caben, y además no es una
            tercera forma de pagar — es mirar lo que llevas. */}
        {dosRenglones && (
          <button
            type="button"
            onClick={openCart}
            className="nota shrink-0 underline underline-offset-4 hover:text-text"
          >
            {t("minicart.view")}
          </button>
        )}
      </div>

      {dosRenglones ? (
        <div className="flex items-center gap-2">
          {sinTalla ? (
            // Sin talla no se puede surtir: el cajón es donde se elige. Vale
            // para las dos cajas — sin talla el taller no sabe qué par hacer.
            <button type="button" onClick={openCart} className="btn h-12 w-full">
              {t("cart.checkout")}
            </button>
          ) : (
            dosCajas
          )}
        </div>
      ) : (
        <>
          <button
            type="button"
            onClick={openCart}
            className="btn btn-ter min-h-11 text-sm whitespace-nowrap"
          >
            {t("minicart.view")}
          </button>
          {sinTalla ? (
            <button type="button" onClick={openCart} className="btn shrink-0">
              {t("cart.checkout")}
            </button>
          ) : (
            <a href={pagarHref} onClick={rastrearPago} className="btn shrink-0">
              {t("cart.checkout")}
            </a>
          )}
        </>
      )}
    </div>
  )
}
