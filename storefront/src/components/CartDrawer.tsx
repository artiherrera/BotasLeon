"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { LocalizedLink as Link } from "@/components/LocalizedLink"
import { useCart } from "./CartProvider"
import { PaymentIcons } from "./PaymentIcons"
import { CustomsTaxIdField, useCustomsGate, enfocarTaxId } from "./CustomsTaxIdField"
import { formatMoney } from "@/lib/utils"
import { FreeShippingProgress } from "@/components/FreeShippingProgress"
import { clearPendingDiscount, getPendingDiscount, withDiscount } from "@/lib/discount/client"
import { NotaMsiCarrito } from "./NotaMsiCarrito"
import { track } from "@/lib/klaviyo/client"
import { gaEvent } from "@/lib/ga/events"
import { useFocusTrap } from "@/lib/useFocusTrap"
import { useMarcarCajonAbierto } from "@/lib/cajones"
import { useT } from "@/lib/i18n/context"
import { PromoParCarrito } from "@/components/PromoParCarrito"
import { ResumenPago } from "@/components/ResumenPago"
import { RecentlyViewed } from "@/components/RecentlyViewed"
import { SugerenciaCinto } from "@/components/SugerenciaCinto"
import { checkoutHref } from "@/lib/checkout"
import { BotonMercadoPago } from "@/components/BotonMercadoPago"
import { useMercadoPago, useMercadoPagoPublico } from "@/lib/mercadopago/contexto"
import {
  esCodigoDelSitio,
  faltaCodigoCinto,
  sincronizarCintoEnServidor,
} from "@/lib/cinto-mitad/cliente"
import { CartLineSize } from "@/components/CartLineSize"
import { SIZE_ATTR, isDefaultOption, missingSizeLines } from "@/lib/cart/line-size"

/**
 * CartDrawer — sidebar lateral derecho con líneas del cart.
 *
 * - Click en backdrop o ESC cierra.
 * - Bloquea scroll del body cuando está abierto.
 * - "Pagar" hace window.location = checkoutUrl → Shopify hosted
 *   checkout. Toda la lógica de pago/envío/tax la maneja Shopify.
 */
// Nombres de opción/atributo que llegan en español desde Shopify → llave i18n
// (para mostrar "Size" en vez de "Talla" en inglés). El valor no se traduce.
const OPT_LABEL_KEY: Record<string, string> = {
  talla: "filters.size",
  color: "filters.color",
  material: "filters.material",
}

export function CartDrawer() {
  const {
    cart,
    isOpen,
    isPending,
    lastAdded,
    closeCart,
    updateLine,
    removeLine,
    applyDiscount,
    removeDiscount,
  } = useCart()
  const { esconderShopify } = useMercadoPago()
  const mpCobra = useMercadoPagoPublico()
  const t = useT()
  const sizeBlocked = missingSizeLines(cart).length > 0 // sin talla no se puede surtir
  // Sin Tax ID no cruza la aduana de EE.UU.: obligatorio desde el 2026-10-12.
  // En la .mx `blocked` es siempre false (ver CustomsTaxIdField).
  const { blocked: aduanaBloquea } = useCustomsGate()
  // Traduce el NOMBRE de la opción/atributo (Talla/Color/Material vienen en
  // español desde Shopify) sin tocar el valor. Si no lo conocemos, lo deja igual.
  const optLabel = (name: string): string => {
    const key = OPT_LABEL_KEY[name.trim().toLowerCase()]
    return key ? t(key) : name
  }
  const [codeInput, setCodeInput] = useState("")
  const [applyingCode, setApplyingCode] = useState(false)
  const [codeError, setCodeError] = useState<string | null>(null)
  // Escondido por defecto: mostrarlo sube el abandono — quien no trae código
  // se va a buscar uno y no vuelve (Baymard). Quien sí lo trae, lo despliega.
  const [mostrarCupon, setMostrarCupon] = useState(false)

  // Código(s) de descuento válidos ya aplicados en el carrito.
  // Solo los que escribió el cliente. El del cinto lo pone el sitio y se
  // enseña en el resumen, no como cupón (ver lib/cinto-mitad/cliente.ts).
  const appliedCodes = (cart?.discountCodes ?? []).filter(
    (d) => d.applicable && !esCodigoDelSitio(d.code)
  )

  // Auto-aplica un código pendiente (llegó por link mágico /discount?code=CODE)
  // al abrir el carrito, para que también se valide y muestre aquí. Un intento
  // por código (ref) para no repetir en loop.
  const autoTriedRef = useRef<string | null>(null)
  useEffect(() => {
    if (!isOpen || !cart) return
    const pend = getPendingDiscount()
    if (!pend) return
    const already = (cart.discountCodes ?? []).some(
      (d) => d.applicable && d.code.toLowerCase() === pend.toLowerCase()
    )
    if (already) {
      clearPendingDiscount()
      return
    }
    // Respeta un código que el cliente ya aplicó a mano: la promo no lo pisa.
    if ((cart.discountCodes ?? []).some((d) => d.applicable)) return
    if (autoTriedRef.current === pend) return
    autoTriedRef.current = pend
    applyDiscount(pend)
  }, [isOpen, cart, applyDiscount])

  const handleApplyCode = async (e: React.FormEvent) => {
    e.preventDefault()
    const c = codeInput.trim()
    if (!c || applyingCode) return
    setApplyingCode(true)
    setCodeError(null)
    const r = await applyDiscount(c)
    setApplyingCode(false)
    if (r.ok) setCodeInput("")
    else setCodeError(r.message ?? t("cart.codeError"))
  }

  useEffect(() => {
    if (isOpen) document.body.style.overflow = "hidden"
    else document.body.style.overflow = ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [isOpen])

  // Diálogo accesible: foco atrapado dentro del drawer, restaurado al
  // disparador al cerrar, y Escape para cerrar.
  // Aparta la barra de cookies mientras el cajón está abierto: comparten capa
  // y si no, se pinta encima del botón de Pagar.
  useMarcarCajonAbierto(isOpen)

  const drawerRef = useFocusTrap<HTMLElement>(isOpen, closeCart)

  const lines = cart?.lines ?? []
  const isEmpty = lines.length === 0
  const subtotalNum = cart ? parseFloat(cart.cost.subtotalAmount.amount) : 0
  const subtotalCurrency = cart?.cost.subtotalAmount.currencyCode ?? "USD"
  const totalNum = cart ? parseFloat(cart.cost.totalAmount.amount) : 0
  // Ahorro reflejado en el carrito: subtotal (antes del descuento) − total
  // (después). Pre-checkout no hay envío/impuesto, así que la diferencia es el
  // descuento de un código de orden.
  const discountTotal = Math.max(0, subtotalNum - totalNum)

  /**
   * Último seguro antes de salir al checkout de Shopify.
   *
   * Cada movimiento del carrito ya sincroniza, así que lo normal es que el
   * código ya esté puesto y este clic no espere nada. Pero un carrito abierto
   * en otra pestaña, o restaurado de ayer, puede llegar aquí sin él: en ese
   * caso se frena la navegación el tiempo que tarde la llamada —menos de un
   * segundo— y se sale con el descuento puesto. Salir sin él significaría
   * cobrarle al cliente el cinto entero.
   */
  const alPagar = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    const url = e.currentTarget.href
    if (cart && faltaCodigoCinto(cart)) {
      e.preventDefault()
      await sincronizarCintoEnServidor(cart.id)
      handleCheckoutClick()
      window.location.href = url
      return
    }
    handleCheckoutClick()
  }

  const handleCheckoutClick = () => {
    if (!cart) return
    track("Started Checkout", {
      $value: subtotalNum,
      currency: subtotalCurrency,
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

    // GA4 begin_checkout — para el embudo en Google Analytics.
    gaEvent("begin_checkout", {
      currency: subtotalCurrency,
      value: subtotalNum,
      items: cart.lines.map((l) => ({
        item_id: l.merchandise.product.handle,
        item_name: l.merchandise.product.title,
        price: parseFloat(l.merchandise.price.amount),
        quantity: l.quantity,
      })),
    })
    // Nota: InitiateCheckout y Purchase los dispara el canal de Facebook de
    // Shopify (CAPI) en el checkout; no los duplicamos desde aquí.
  }

  return (
    <>
      <div
        onClick={closeCart}
        aria-hidden={!isOpen}
        className={`fixed inset-0 bg-black/40 z-50 transition-opacity duration-[180ms] ${
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      />

      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label={t("cart.ariaLabel")}
        inert={!isOpen}
        // `carrito-grande` sube el texto chico de todo el cajón un escalón
        // (ver globals.css). 30rem y no 28: con la letra más grande, el nombre
        // de la bota y su precio se peleaban el renglón.
        className={`carrito-grande fixed top-0 right-0 h-full w-full sm:w-[30rem] bg-bg border-l border-border z-50 transition-transform duration-[180ms] flex flex-col ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-border">
          <h2 className="font-body text-lg font-medium text-text">
            {t("cart.title")}
            {cart && cart.totalQuantity > 0 && (
              <span className="text-text-muted font-normal ml-2">
                ({cart.totalQuantity})
              </span>
            )}
          </h2>
          <button
            onClick={closeCart}
            aria-label={t("cart.close")}
            data-autofocus
            className="p-3 -mr-3 hover:bg-bg-alt rounded transition-colors"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Se acaba de agregar algo: dilo. Antes el cajón abría titulado
            "Tu carrito" y el comprador tenía que deducir que había funcionado. */}
        {lastAdded && !isEmpty && (
          <div role="status" className="flex items-start gap-3 px-6 py-3 bg-bg-alt border-b border-border cuerpo">
            <span className="mt-0.5 text-text"><CheckIcon /></span>
            <p className="text-text leading-snug">
              <span className="text-text-muted">{t("cart.addedBanner")}</span>{" "}
              <span className="font-medium">{lastAdded}</span>
            </p>
          </div>
        )}

        {/* Empty state */}
        {isEmpty ? (
          /* Centrado CUANDO CABE, con desplazamiento cuando no. El vacío ya no
             es solo un icono y una frase: debajo van las botas que esta
             persona estaba viendo, y en un teléfono de 844px eso pasaba del
             borde. Sin el overflow quedaba cortado y sin manera de llegar. */
          <div className="flex-1 overflow-y-auto">
          <div className="flex min-h-full flex-col items-center justify-center text-center px-6 py-10">
            <div className="w-16 h-16 mb-5 text-text-subtle">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                <path d="M3 6h18" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
            </div>
            <p className="cuerpo-l text-text mb-2">
              {t("cart.empty")}
            </p>
            <p className="cuerpo text-text-muted mb-6 max-w-xs">
              {t("cart.emptyDesc")}
            </p>
            <Link
              href="/products"
              onClick={closeCart}
              className="btn"
            >
              {t("cart.viewCatalog")}
            </Link>

            {/* Carrito vacío con historial: la salida más corta no es el
                catálogo entero, es la bota que esta persona ya estaba viendo.
                Sin historial no se pinta nada y el vacío queda como estaba. */}
            <RecentlyViewed variante="cajon" onNavegar={closeCart} />
          </div>
          </div>
        ) : (
          <>
            {/* TODO LO QUE NO DECIDE NADA VIAJA AQUÍ DENTRO.
                Antes el pie llevaba once cosas —cupón, IVA, entrega, envío,
                tarjetas, meses, dos botones— y se comía 476 de los 844 px de un
                teléfono: a los productos les quedaban 283 px de ventana para
                505 px de botas (medido con tres pares el 2026-09-27). Se veía
                media compra por una rendija, y el dueño lo dijo sin rodeos.

                Ahora abajo solo se queda lo que se mira JUSTO antes de pagar:
                cuánto es, cuánto me ahorré y el botón. El resto —que se lee una
                vez, o ninguna— baja aquí y se desplaza con los productos. */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              <div className="divide-y divide-border">
              {lines.map((line) => {
                const v = line.merchandise
                // Lo que Shopify le quitó a ESTA línea (promoción del par).
                const descuentoLinea = (line.discountAllocations ?? []).reduce(
                  (a, d) => a + parseFloat(d.discountedAmount.amount || "0"),
                  0
                )
                const subtitle = [
                  ...v.selectedOptions
                    .filter((o) => !isDefaultOption(o.name, o.value))
                    .map((o) => `${optLabel(o.name)}: ${o.value}`),
                  ...(line.attributes ?? [])
                    .filter((a) => a.value && a.key !== SIZE_ATTR)
                    .map((a) => `${optLabel(a.key)}: ${a.value}`),
                ].join(" · ")

                return (
                  <div key={line.id} className="py-4 flex gap-3">
                    <Link
                      href={`/products/${v.product.handle}`}
                      onClick={closeCart}
                      className="plato block w-[100px] shrink-0 self-start"
                    >
                      {v.image ? (
                        <Image
                          src={v.image.url}
                          alt={v.image.altText || v.product.title}
                          fill
                          sizes="100px"
                        />
                      ) : null}
                    </Link>

                    <div className="flex-1 min-w-0">
                      {/* EL NOMBRE SE LLEVA EL RENGLÓN ENTERO.
                          Compartía fila con el precio y, con la letra ya en su
                          tamaño, al nombre le quedaban 155px de los 390 del
                          teléfono: "El Elegante en Venado Café" salía cortado
                          en "El Elegante en Venado…". El precio baja dos
                          renglones, debajo de la talla, donde además se lee
                          junto a lo que lo explica. */}
                      <Link
                        href={`/products/${v.product.handle}`}
                        onClick={closeCart}
                        className="nombre-producto block text-[1.0625rem] text-text leading-snug hover:underline underline-offset-4 line-clamp-2"
                      >
                        {v.product.title}
                      </Link>
                      {subtitle && (
                        <p className="nota mt-1">{subtitle}</p>
                      )}

                      <div className="mt-2">
                        <CartLineSize line={line} compact />
                      </div>

                      {/* EL PRECIO DE LA LÍNEA ES EL DE LA LÍNEA, NO EL DE UNA
                          BOTA. Con dos pares, Shopify devuelve $5,998 y aquí
                          se pintaba ese número a secas, pegado al nombre de la
                          bota: el dueño leyó "$5,998" y entendió que esa bota
                          costaba eso. Con cantidad mayor que uno se dice la
                          cuenta entera —"2 × $2,999"— encima del total.

                          Con la promoción del par, Shopify parte la cantidad
                          en dos líneas y una llega a mitad de precio. Sin el
                          precio anterior tachado, esa línea parece un error de
                          la tienda. */}
                      {line.quantity > 1 && (
                        <p className="nota mt-2">
                          {line.quantity} ×{" "}
                          {formatMoney(
                            line.merchandise.price.amount,
                            line.merchandise.price.currencyCode
                          )}
                        </p>
                      )}
                      <p
                        className={`precio text-[1.1875rem] text-text ${
                          line.quantity > 1 ? "mt-0.5" : "mt-2"
                        }`}
                      >
                        {descuentoLinea > 0 && (
                          <span className="mr-2 text-sm font-normal text-text-muted line-through">
                            {formatMoney(
                              String(
                                parseFloat(line.cost.totalAmount.amount) + descuentoLinea
                              ),
                              line.cost.totalAmount.currencyCode
                            )}
                          </span>
                        )}
                        {formatMoney(
                          line.cost.totalAmount.amount,
                          line.cost.totalAmount.currencyCode
                        )}
                      </p>

                      <div className="flex items-center justify-between mt-3">
                        <div className="inline-flex items-center border border-border">
                          <button
                            type="button"
                            onClick={() =>
                              updateLine(line.id, Math.max(1, line.quantity - 1))
                            }
                            disabled={isPending || line.quantity <= 1}
                            aria-label={t("cart.decrease")}
                            className="w-12 h-12 flex items-center justify-center text-lg hover:bg-bg-alt disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                          >
                            −
                          </button>
                          <span className="w-8 text-center text-base">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateLine(line.id, line.quantity + 1)}
                            disabled={isPending}
                            aria-label={t("cart.increase")}
                            className="w-12 h-12 flex items-center justify-center text-lg hover:bg-bg-alt disabled:opacity-40 transition-colors"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeLine(line.id)}
                          disabled={isPending}
                          className="nota inline-flex h-11 items-center underline underline-offset-4 hover:text-text transition-colors"
                        >
                          {t("cart.remove")}
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
              </div>

              {/* El cinto que va con la bota. Debajo de lo que ya eligió, que
                  es donde se mira "¿me falta algo?". Solo si hay botas y aún
                  no hay cinto. */}
              <SugerenciaCinto cart={cart} />

              {/* EL EMPUJÓN, PEGADO A LAS BOTAS Y NO EN EL PIE.
                  "Agrega otro y el segundo sale a mitad de precio" es una
                  propuesta, no una cifra: se lee junto a lo que ya elegiste,
                  no junto al botón de pagar. Y en el pie costaba 76px de los
                  844 de un teléfono — tres renglones quitándole ventana a las
                  botas, que es la pelea que este cajón ya perdió una vez.

                  Antes no se veía NUNCA cuando había cualquier descuento: la
                  caja del ahorro se pintaba en su lugar. Quien llevaba un
                  botín rebajado era justo a quien había que decírselo. */}
              <div className="empty:hidden mt-4">
                <PromoParCarrito cart={cart} />
              </div>

              {/* Lo secundario, bajo una regla que lo separa de la compra. */}
              <div className="mt-5 border-t border-border pt-5">
              {/* EL TAX ID VA PRIMERO, no al final de lo secundario: desde que
                  es obligatorio ya no es un dato "por si acaso", es la puerta
                  del pago. Enterrado debajo del cupón y de la entrega, el
                  comprador llegaba al botón bloqueado sin saber por qué. En la
                  .mx no se pinta. */}
              <CustomsTaxIdField />
              {/* Código de descuento: chip si ya hay uno aplicado (validado por
                  Shopify), o input para escribirlo. El descuento viaja solo al
                  checkout hospedado porque queda en el carrito. */}
              {appliedCodes.length > 0 ? (
                <div className="mb-3 space-y-2">
                  {appliedCodes.map((d) => (
                    <div
                      key={d.code}
                      className="flex items-center justify-between gap-2 border border-border bg-bg px-3 py-2"
                    >
                      <span className="flex items-center gap-2 text-sm font-medium text-text">
                        <CheckIcon />
                        {d.code}
                        {discountTotal > 0 && (
                          <span className="nota">
                            (−{formatMoney(String(discountTotal), subtotalCurrency)})
                          </span>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={removeDiscount}
                        disabled={isPending}
                        className="nota underline underline-offset-4 hover:text-text disabled:opacity-40 transition-colors"
                      >
                        {t("cart.remove")}
                      </button>
                    </div>
                  ))}
                </div>
              ) : !mostrarCupon ? (
                <button
                  type="button"
                  onClick={() => setMostrarCupon(true)}
                  className="mb-3 nota underline underline-offset-4 hover:text-text transition-colors"
                >
                  {t("cart.promoToggle")}
                </button>
              ) : (
                <form onSubmit={handleApplyCode} className="mb-3">
                  <label htmlFor="promo-code" className="mb-1.5 block nota">
                    {t("cart.promoLabel")}
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="promo-code"
                      type="text"
                      value={codeInput}
                      onChange={(e) => {
                        setCodeInput(e.target.value)
                        if (codeError) setCodeError(null)
                      }}
                      placeholder={t("cart.promoPlaceholder")}
                      autoComplete="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      className="campo min-w-0 flex-1 uppercase"
                    />
                    <button
                      type="submit"
                      disabled={applyingCode || !codeInput.trim()}
                      className="btn btn-sec whitespace-nowrap"
                    >
                      {applyingCode ? "..." : t("cart.apply")}
                    </button>
                  </div>
                  {codeError && (
                    <p className="mt-1.5 nota font-semibold text-text" aria-live="polite">
                      {codeError}
                    </p>
                  )}
                </form>
              )}

              {/* Entrega estimada: no saber cuándo llega es motivo de abandono
                  (Baymard). La cifra sale de lib/entrega.ts, por mercado. */}
              <p className="nota mt-1 mb-4">
                {t("cart.deliveryLabel")}: {t("envio.plazoCorto")}
              </p>

              {/* Solo renderiza en el despliegue de México; en el de EE.UU. no
                  hay envío gratis y el componente devuelve null. */}
              <FreeShippingProgress amount={totalNum} currency={subtotalCurrency} />

              {/* Los meses, JUSTO ANTES de pagar. Se anunciaban en la ficha y
                  aquí no se decía nada: quien elegía la bota por los meses
                  llegaba al botón sin verlos confirmados. Sobre el TOTAL, que
                  es lo que difiere el banco, no sobre el subtotal. */}
              <NotaMsiCarrito total={totalNum} moneda={subtotalCurrency} />

              {/* La otra salida. Sin esto, la única forma de "no pagar aún" era
                  la X, y cerrar con la X se siente como cancelar. */}
              <button
                type="button"
                onClick={closeCart}
                className="btn btn-ter mt-2 block w-full text-center py-3 text-base text-text-muted hover:text-text transition-colors"
              >
                {t("cart.keepShopping")}
              </button>
              </div>
            </div>

            {/* Footer con totales + checkout */}
            <div
              className="shrink-0 border-t border-border px-6 pt-4 bg-bg-alt"
              style={{
                paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))",
              }}
            >
              {/* Cuánto te ahorras y cuánto pagas. El descuento de código ya
                  va sumado ahí dentro, así que no hay renglón aparte: el chip
                  del código, con su monto, sigue arriba junto al campo. */}
              <ResumenPago cart={cart} className="mb-3" />

              {/* Los medios de pago, junto a Pagar. */}
              <PaymentIcons className="mb-3 justify-center" />

              <BotonMercadoPago className="mb-3 h-14 text-[1.0625rem]" />
              {cart?.checkoutUrl && !esconderShopify ? (
                sizeBlocked || aduanaBloquea ? (
                  <>
                    <button
                      type="button"
                      disabled
                      aria-disabled
                      // En contorno, no en tinta: con solo la opacidad al 50%
                      // el botón bloqueado seguía leyéndose como el que sí
                      // paga, y el comprador lo picaba sin entender por qué no
                      // pasaba nada.
                      className="btn btn-sec h-14 w-full text-[1.0625rem]"
                    >
                      {t("cart.checkout")}
                    </button>
                    {/* La talla manda: sin ella el pedido no se puede surtir. */}
                    {sizeBlocked ? (
                      <p className="nota font-semibold text-text text-center mt-2">{t("cart.sizeBlocked")}</p>
                    ) : (
                      // El aviso del Tax ID ES el camino al campo: está arriba,
                      // dentro de la zona que se desplaza, y un comprador con
                      // el botón bloqueado no tiene por qué ir a buscarlo.
                      <button
                        type="button"
                        onClick={enfocarTaxId}
                        className="nota mt-2 block w-full text-center font-semibold text-text underline underline-offset-4"
                      >
                        {t("cart.taxIdBlocked")}
                      </button>
                    )}
                  </>
                ) : (
                  /* DOS CAJAS, Y UNA MANDA.
                      Las dos estaban en tinta negra y del mismo tamaño: dos
                      botones idénticos uno encima de otro no son una elección,
                      son una duda. Mercado Pago queda en tinta —es la caja que
                      el dueño quiere primero en México— y esta en contorno. No
                      se esconde ni se mueve: sigue aquí, se ve y se toca. */
                  <a
                    href={withDiscount(checkoutHref(cart.checkoutUrl))}
                    onClick={alPagar}
                    className={`btn h-14 w-full text-[1.0625rem] ${mpCobra ? "btn-sec" : ""}`}
                  >
                    {t("cart.checkout")}
                  </a>
                )
              ) : null}
            </div>
          </>
        )}
      </aside>
    </>
  )
}

function CheckIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  )
}
