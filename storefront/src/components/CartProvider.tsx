"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react"
import { SIZE_ATTR } from "@/lib/cart/line-size"
import { esCodigoDelSitio } from "@/lib/cinto-mitad/cliente"
import { COUNTRY } from "@/lib/market"
import { useRouter } from "next/navigation"
import { useLocale } from "@/lib/i18n/context"
import {
  clientAddLines,
  clientCreateCart,
  clientGetCart,
  clientRemoveLines,
  clientUpdateAttributes,
  clientUpdateBuyerIdentity,
  clientUpdateDiscountCodes,
  clientUpdateLines,
  fijarIdiomaCarrito,
} from "@/lib/cart/client"
import { clearPendingDiscount, withDiscount } from "@/lib/discount/client"
import { checkoutHref } from "@/lib/checkout"
import { track } from "@/lib/klaviyo/client"
import { pixelTrack, toContentId } from "@/lib/meta/pixel"
import { gaEvent } from "@/lib/ga/events"
import type { Cart } from "@/lib/shopify/types"
import { sincronizarCintoEnServidor } from "@/lib/cinto-mitad/cliente"

/**
 * CartProvider — estado del carrito 100% en cliente.
 *
 * - cartId vive en localStorage (sobrevive refresh, expira con
 *   localStorage del navegador o cuando Shopify lo limpia).
 * - Al mount: lee cartId de localStorage, hace fetch a Shopify para
 *   traer el cart actual. Si Shopify devuelve null (cart expirado o
 *   convertido en pedido), borra el localStorage y arranca limpio.
 * - Todas las mutaciones se hacen browser→Shopify directo (sin pasar
 *   por nuestro server). Esto evita server actions + cookies que
 *   Amplify Hosting no maneja bien en Next 16.
 * - El layout queda SYNC (no async) → todas las rutas permanecen
 *   static + revalidate, que es el patrón que Amplify sí sirve.
 */

const STORAGE_KEY = "botasleon:cartId"

export type ToastVariant = "success" | "error" | "info"
export type ToastMessage = { msg: string; variant?: ToastVariant }

type CartContextValue = {
  cart: Cart | null
  ready: boolean        // false durante hidratación inicial
  isPending: boolean    // true durante una mutación
  isOpen: boolean
  openCart: () => void
  closeCart: () => void
  toggleCart: () => void
  addItem: (
    merchandiseId: string,
    quantity?: number,
    attributes?: Array<{ key: string; value: string }>
  ) => void
  /**
   * VARIAS LÍNEAS EN UNA SOLA LLAMADA. Lo pide el conjunto "bota + cinto" de la
   * ficha: dos productos que entran juntos al carrito.
   *
   * No se resuelve llamando dos veces a `addItem`: las dos llamadas leerían el
   * mismo `cartIdRef` antes de que la primera lo guarde, y con el carrito aún
   * sin crear eso son DOS carritos, uno de los cuales se pierde con su línea
   * dentro. Shopify acepta varias líneas por mutación; se manda una sola.
   */
  addItems: (
    lineas: Array<{
      merchandiseId: string
      quantity?: number
      attributes?: Array<{ key: string; value: string }>
    }>
  ) => void
  // "Comprar ahora": checkout directo con SOLO ese par. El carrito guardado no
  // se toca — es el comportamiento de Amazon y del botón nativo de Shopify.
  buyNow: (
    merchandiseId: string,
    attributes?: Array<{ key: string; value: string }>
  ) => void
  /**
   * AGREGAR Y PASAR A PAGAR POR MERCADO PAGO, en un solo gesto.
   *
   * Existe porque el botón de la ficha era un enlace a secas: llevaba a
   * /pago/datos SIN meter la bota en el carrito, y como el cobro por Mercado
   * Pago lee el carrito de verdad —no un carrito desechable como «Comprar
   * ahora»—, el cliente llegaba a pagar y le salía «Tu carrito está vacío».
   * El botón de pago principal de México terminaba en un callejón sin salida
   * salvo que se hubiera tocado «Agregar al carrito» antes. Lo cazó el dueño
   * el 2026-12-21; reproducido en vivo antes de tocar nada.
   *
   * Va aquí y no en el componente porque hay que ESPERAR a que la línea esté
   * en el carrito antes de navegar, y `addItems` no devuelve promesa: está
   * dentro de una transición, que es justo lo que hace falta para que el
   * botón se deshabilite mientras tanto y no haya dos clics.
   *
   * No abre pestaña nueva, al revés que el botón del cajón, y no es un
   * descuido: una pestaña solo se puede abrir dentro del gesto del clic, y
   * aquí para cuando se sabe que la línea entró el gesto ya pasó. El
   * navegador la bloquearía. En la ficha, además, ir en la misma pestaña es
   * lo normal; la pestaña aparte se pidió para el cajón del carrito.
   */
  pagarConMercadoPago: (
    lineas: Array<{
      merchandiseId: string
      quantity?: number
      attributes?: Array<{ key: string; value: string }>
    }>,
    destino: string
  ) => void
  /** Comprar ahora con varias piezas (el combo bota + cinto). */
  buyNowVarios: (
    lineas: Array<{
      merchandiseId: string
      quantity?: number
      attributes?: Array<{ key: string; value: string }>
    }>
  ) => void
  updateLine: (lineId: string, quantity: number) => void
  // Fija/cambia la TALLA de una línea (atributo, no variante — ver
  // lib/cart/line-size.ts). Permite agregar sin talla y elegirla en el carrito.
  setLineSize: (lineId: string, size: string) => void
  removeLine: (lineId: string) => void
  // Reemplaza el set de atributos del carrito (ej. Tax ID de aduana).
  updateAttributes: (attributes: Array<{ key: string; value: string }>) => void
  // Aplica un código de descuento y lo valida contra Shopify. Devuelve si se
  // aceptó; si no, un mensaje para mostrar inline.
  applyDiscount: (code: string) => Promise<{ ok: boolean; message?: string }>
  // Quita el/los código(s) de descuento del carrito.
  removeDiscount: () => void
  itemCount: number
  // Título del par recién agregado — el cajón lo anuncia al abrir. Se borra
  // al cerrar el cajón, así no reaparece en aperturas posteriores.
  lastAdded: string | null
  toast: ToastMessage | null
  showToast: (msg: string, variant?: ToastVariant) => void
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null)
  const [ready, setReady] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const [lastAdded, setLastAdded] = useState<string | null>(null)
  const cartIdRef = useRef<string | null>(null)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // País del carrito = mercado del despliegue (ver lib/market.ts). Decide la
  // moneda del checkout, y re-alinea un carrito viejo guardado en otra moneda.
  const { locale } = useLocale()

  // El idioma del checkout se decide al pedirle el carrito a Shopify, así que
  // hay que fijarlo ANTES de cualquier operación — no en un efecto, que correría
  // después del primer render y dejaría el primer carrito en el idioma anterior.
  fijarIdiomaCarrito(locale)

  const countryCode = COUNTRY
  const countryRef = useRef(countryCode)
  useEffect(() => {
    countryRef.current = countryCode
  }, [countryCode])

  // Hidratación inicial — corre solo en cliente.
  useEffect(() => {
    const stored = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null
    if (!stored) {
      setReady(true)
      return
    }
    cartIdRef.current = stored
    clientGetCart(stored)
      .then((c) => {
        if (c) {
          setCart(c)
          // El carrito guardado puede venir de otra pestaña, de ayer, o de
          // antes de que existiera la promoción: que el servidor lo revise.
          sincronizarCintoEnServidor(c.id).then((corregido) => {
            if (corregido) setCart(corregido)
          })
        } else {
          // Cart expirado o convertido en pedido — limpiar
          localStorage.removeItem(STORAGE_KEY)
          cartIdRef.current = null
        }
      })
      .catch((e) => {
        console.warn("[cart] hidratación falló, arrancando limpio:", e)
        localStorage.removeItem(STORAGE_KEY)
        cartIdRef.current = null
      })
      .finally(() => setReady(true))
  }, [])

  const persist = useCallback((c: Cart) => {
    setCart(c)
    cartIdRef.current = c.id
    try {
      localStorage.setItem(STORAGE_KEY, c.id)
    } catch {
      // localStorage puede fallar en modo privado, no es bloqueante
    }
  }, [])

  /**
   * Guarda el carrito y, enseguida, deja que el servidor ponga o quite el
   * código del cinto a mitad (ver lib/cinto-mitad). Se usa después de CADA
   * movimiento: agregar, quitar, cambiar cantidad o talla, y al cargar un
   * carrito guardado. Si el servidor no cambia nada —el caso normal— devuelve
   * null y no se vuelve a pintar.
   *
   * El segundo guardado usa `persist` a secas, no esta función: así no se
   * llama a sí misma.
   */
  const persistYSincronizar = useCallback(
    (c: Cart) => {
      persist(c)
      sincronizarCintoEnServidor(c.id).then((corregido) => {
        if (corregido) persist(corregido)
      })
    },
    [persist]
  )

  // Al cambiar de idioma (o al cargar), alinea el mercado/moneda del carrito
  // existente con el idioma actual. Sin esto, un carrito creado en español (MXN)
  // seguiría cobrando pesos aunque el usuario cambie a inglés.
  useEffect(() => {
    if (!ready) return
    const id = cartIdRef.current
    if (!id) return
    clientUpdateBuyerIdentity(id, countryCode)
      .then((c) => persistYSincronizar(c))
      .catch((e) => console.warn("[cart] buyerIdentity update falló:", e))
  }, [countryCode, ready, persistYSincronizar])

  const openCart = useCallback(() => setIsOpen(true), [])
  const closeCart = useCallback(() => { setIsOpen(false); setLastAdded(null) }, [])
  const toggleCart = useCallback(() => setIsOpen((v) => !v), [])

  const showToast = useCallback((msg: string, variant: ToastVariant = "info") => {
    setToast({ msg, variant })
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => {
      setToast(null)
      toastTimerRef.current = null
    }, 3000)
  }, [])

  // Cleanup pendiente al unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  const addItem = useCallback(
    (
      merchandiseId: string,
      quantity = 1,
      attributes?: Array<{ key: string; value: string }>
    ) => {
      // Atributos de línea (ej. Talla cuando no hay variante por talla) — se
      // guardan en el pedido para que la tienda sepa qué talla surtir.
      const line = attributes?.length
        ? { merchandiseId, quantity, attributes }
        : { merchandiseId, quantity }
      startTransition(async () => {
        try {
          const id = cartIdRef.current
          const updated = id
            ? await clientAddLines(id, [line])
            : await clientCreateCart([line], countryRef.current)
          persistYSincronizar(updated)
          const lastLine = updated.lines[updated.lines.length - 1]
          setLastAdded(lastLine?.merchandise.product.title ?? null)
          setIsOpen(true)
          // Trigger Klaviyo event para que abandoned cart flow tenga data
          if (lastLine) {
            track("Added to Cart", {
              $value: parseFloat(updated.cost.subtotalAmount.amount),
              ItemId: lastLine.merchandise.id,
              ProductName: lastLine.merchandise.product.title,
              CheckoutURL: updated.checkoutUrl,
              Items: updated.lines.map((l) => ({
                ProductName: l.merchandise.product.title,
                ProductId: l.merchandise.product.handle,
                Quantity: l.quantity,
              })),
            })

            // Meta AddToCart — content_ids = ID de variante (item del catálogo).
            pixelTrack("AddToCart", {
              content_type: "product",
              content_ids: [toContentId(lastLine.merchandise.id)],
              content_name: lastLine.merchandise.product.title,
              value: parseFloat(lastLine.merchandise.price.amount),
              currency: lastLine.merchandise.price.currencyCode,
            })

            // GA4 add_to_cart — para el embudo en Google Analytics.
            gaEvent("add_to_cart", {
              currency: lastLine.merchandise.price.currencyCode,
              value: parseFloat(lastLine.merchandise.price.amount),
              items: [
                {
                  item_id: lastLine.merchandise.product.handle,
                  item_name: lastLine.merchandise.product.title,
                  price: parseFloat(lastLine.merchandise.price.amount),
                  quantity: 1,
                },
              ],
            })
          }
        } catch (e) {
          // Si el cart se invalidó server-side, intentar crear uno nuevo
          const msg = e instanceof Error ? e.message : String(e)
          if (cartIdRef.current && /does not exist|not found/i.test(msg)) {
            try {
              const fresh = await clientCreateCart([line], countryRef.current)
              persistYSincronizar(fresh)
              setIsOpen(true)
              return
            } catch (e2) {
              console.error("[cart] retry falló:", e2)
            }
          }
          console.error("[cart] addItem falló:", e)
          showToast(`No se pudo agregar al carrito: ${msg}`, "error")
        }
      })
    },
    [persistYSincronizar, showToast]
  )

  /**
   * Agregar VARIAS líneas de un golpe (ver el tipo, arriba, para el porqué).
   *
   * Los eventos de Klaviyo, Meta y GA se disparan una vez con el conjunto
   * entero: para el embudo, "agregó bota + cinto" es un solo gesto del
   * comprador, y contarlo dos veces inflaría el AddToCart de la campaña.
   */
  const addItems = useCallback(
    (
      lineas: Array<{
        merchandiseId: string
        quantity?: number
        attributes?: Array<{ key: string; value: string }>
      }>
    ) => {
      const limpias = lineas
        .filter((l) => l.merchandiseId)
        .map((l) => ({
          merchandiseId: l.merchandiseId,
          quantity: l.quantity ?? 1,
          ...(l.attributes?.length ? { attributes: l.attributes } : {}),
        }))
      if (limpias.length === 0) return
      startTransition(async () => {
        const meter = async () => {
          const id = cartIdRef.current
          return id
            ? await clientAddLines(id, limpias)
            : await clientCreateCart(limpias, countryRef.current)
        }
        try {
          let updated
          try {
            updated = await meter()
          } catch (e) {
            const msg = e instanceof Error ? e.message : String(e)
            // Carrito caducado del lado de Shopify: se crea uno nuevo con las
            // mismas líneas en vez de perder el gesto.
            if (cartIdRef.current && /does not exist|not found/i.test(msg)) {
              updated = await clientCreateCart(limpias, countryRef.current)
            } else {
              throw e
            }
          }
          persistYSincronizar(updated)
          const ultimas = updated.lines.slice(-limpias.length)
          setLastAdded(ultimas[0]?.merchandise.product.title ?? null)
          setIsOpen(true)
          if (ultimas.length) {
            const valor = ultimas.reduce(
              (a, l) => a + parseFloat(l.cost.totalAmount.amount || "0"),
              0
            )
            const moneda = ultimas[0].merchandise.price.currencyCode
            track("Added to Cart", {
              $value: parseFloat(updated.cost.subtotalAmount.amount),
              Items: updated.lines.map((l) => ({
                ProductName: l.merchandise.product.title,
                ProductId: l.merchandise.product.handle,
                Quantity: l.quantity,
              })),
              CheckoutURL: updated.checkoutUrl,
            })
            pixelTrack("AddToCart", {
              content_type: "product",
              content_ids: ultimas.map((l) => toContentId(l.merchandise.id)),
              content_name: ultimas.map((l) => l.merchandise.product.title).join(" + "),
              value: valor,
              currency: moneda,
            })
            gaEvent("add_to_cart", {
              currency: moneda,
              value: valor,
              items: ultimas.map((l) => ({
                item_id: l.merchandise.product.handle,
                item_name: l.merchandise.product.title,
                price: parseFloat(l.merchandise.price.amount),
                quantity: l.quantity,
              })),
            })
          }
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e)
          console.error("[cart] addItems falló:", e)
          showToast(`No se pudo agregar al carrito: ${msg}`, "error")
        }
      })
    },
    [persistYSincronizar, showToast]
  )

  /**
   * Agregar al carrito y seguir a pagar. Ver el porqué en el tipo del
   * contexto, arriba.
   *
   * Si no hay líneas que meter —no debería pasar desde la ficha, pero el
   * carrito podría venir ya con todo— navega igual: lo que no puede es
   * quedarse quieto.
   */
  const pagarConMercadoPago = useCallback(
    (
      lineas: Array<{
        merchandiseId: string
        quantity?: number
        attributes?: Array<{ key: string; value: string }>
      }>,
      destino: string
    ) => {
      const limpias = lineas
        .filter((l) => l.merchandiseId)
        .map((l) => ({
          merchandiseId: l.merchandiseId,
          quantity: l.quantity ?? 1,
          ...(l.attributes?.length ? { attributes: l.attributes } : {}),
        }))
      startTransition(async () => {
        try {
          if (limpias.length > 0) {
            const meter = async () => {
              const id = cartIdRef.current
              return id
                ? await clientAddLines(id, limpias)
                : await clientCreateCart(limpias, countryRef.current)
            }
            let updated
            try {
              updated = await meter()
            } catch (e) {
              const msg = e instanceof Error ? e.message : String(e)
              // Mismo rescate que en addItems: carrito caducado del lado de
              // Shopify, se crea uno nuevo con las mismas líneas.
              if (cartIdRef.current && /does not exist|not found/i.test(msg)) {
                updated = await clientCreateCart(limpias, countryRef.current)
              } else {
                throw e
              }
            }
            persistYSincronizar(updated)
          }
          // Navegación del lado del cliente: el proveedor sigue montado y el
          // carrito viaja en memoria, así que la pantalla de pago no depende
          // de que localStorage ya se haya escrito.
          router.push(destino)
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e)
          console.error("[cart] pagarConMercadoPago falló:", e)
          showToast(`No se pudo iniciar el pago: ${msg}`, "error")
        }
      })
    },
    [persistYSincronizar, router, showToast]
  )

  /**
   * EL CUPÓN QUE YA TRAE EL CARRITO, para que «Comprar ahora» no lo tire.
   *
   * «Comprar ahora» arma un carrito NUEVO y desechable con solo ese par, así
   * que todo lo que el cliente había puesto en el suyo —incluido el código que
   * acababa de escribir— se quedaba atrás. Escribía su 10%, tocaba el botón
   * grande y pagaba el precio entero. `withDiscount` solo rescataba el código
   * de un enlace mágico (/discount?code=), no el tecleado.
   *
   * Los códigos DEL SITIO se quedan fuera a propósito: el del cinto a mitad
   * descuenta una cantidad fija y existe porque hay un cinto en el carrito. En
   * un carrito desechable que solo lleva la bota, Shopify podría aplicarle esa
   * cantidad a la bota — y ahí el descuento no es un detalle, son cientos de
   * pesos regalados.
   */
  const cuponDelCarrito = useCallback((): string | null => {
    const d = (cart?.discountCodes ?? []).find(
      (x: { code: string; applicable: boolean }) =>
        x.applicable && !esCodigoDelSitio(x.code)
    )
    return d?.code ?? null
  }, [cart])

  /**
   * Comprar ahora — se salta el carrito.
   *
   * Crea un carrito NUEVO y desechable con solo ese par, en el mercado del
   * despliegue (pesos o dólares), y manda al comprador derecho al checkout en
   * nuestro dominio, arrastrando el código de descuento pendiente si lo hay.
   * Lo que ya tuviera en su carrito guardado sigue ahí intacto: si abandona el
   * checkout y regresa, no perdió nada.
   *
   * Dispara los mismos eventos que "Pagar" desde el cajón, para que el embudo
   * de Klaviyo / GA no vea un checkout salido de la nada.
   */
  const buyNow = useCallback(
    (merchandiseId: string, attributes?: Array<{ key: string; value: string }>) => {
      const line = attributes?.length
        ? { merchandiseId, quantity: 1, attributes }
        : { merchandiseId, quantity: 1 }
      startTransition(async () => {
        try {
          const rapido = await clientCreateCart([line], countryRef.current)
          const l = rapido.lines[0]
          const valor = parseFloat(rapido.cost.subtotalAmount.amount)
          const moneda = rapido.cost.subtotalAmount.currencyCode
          if (l) {
            track("Started Checkout", {
              $value: valor,
              currency: moneda,
              ItemCount: rapido.totalQuantity,
              items: [{
                ProductName: l.merchandise.product.title,
                ItemId: l.merchandise.id,
                Quantity: l.quantity,
                Price: parseFloat(l.cost.totalAmount.amount),
                ProductCategories: [],
                ProductURL: `/products/${l.merchandise.product.handle}`,
              }],
              CheckoutURL: rapido.checkoutUrl,
            })
            gaEvent("begin_checkout", {
              currency: moneda,
              value: valor,
              items: [{
                item_id: l.merchandise.product.handle,
                item_name: l.merchandise.product.title,
                price: parseFloat(l.merchandise.price.amount),
                quantity: 1,
              }],
            })
          }
          window.location.assign(
            withDiscount(checkoutHref(rapido.checkoutUrl), cuponDelCarrito())
          )
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e)
          console.error("[cart] buyNow falló:", e)
          showToast(`No se pudo iniciar el pago: ${msg}`, "error")
        }
      })
    },
    [cuponDelCarrito, showToast]
  )

  /**
   * Comprar ahora, pero con VARIAS piezas: la bota y el cinto del combo.
   *
   * Mismo trato que `buyNow` —carrito nuevo y desechable, el guardado no se
   * toca— con la única diferencia de que entran juntas. Existe porque la ficha
   * dejó de tener un botón por oferta: hay UNO solo, "Comprar ahora", y lo que
   * el comprador haya marcado arriba viaja con él.
   */
  const buyNowVarios = useCallback(
    (
      lineas: Array<{
        merchandiseId: string
        quantity?: number
        attributes?: Array<{ key: string; value: string }>
      }>
    ) => {
      const limpias = lineas
        .filter((l) => l.merchandiseId)
        .map((l) => ({
          merchandiseId: l.merchandiseId,
          quantity: l.quantity ?? 1,
          ...(l.attributes?.length ? { attributes: l.attributes } : {}),
        }))
      if (limpias.length === 0) return
      startTransition(async () => {
        try {
          const rapido = await clientCreateCart(limpias, countryRef.current)
          const valor = parseFloat(rapido.cost.subtotalAmount.amount)
          const moneda = rapido.cost.subtotalAmount.currencyCode
          track("Started Checkout", {
            $value: valor,
            currency: moneda,
            ItemCount: rapido.totalQuantity,
            items: rapido.lines.map((l) => ({
              ProductName: l.merchandise.product.title,
              ItemId: l.merchandise.id,
              Quantity: l.quantity,
              Price: parseFloat(l.cost.totalAmount.amount),
              ProductCategories: [],
              ProductURL: `/products/${l.merchandise.product.handle}`,
            })),
            CheckoutURL: rapido.checkoutUrl,
          })
          gaEvent("begin_checkout", {
            currency: moneda,
            value: valor,
            items: rapido.lines.map((l) => ({
              item_id: l.merchandise.product.handle,
              item_name: l.merchandise.product.title,
              price: parseFloat(l.merchandise.price.amount),
              quantity: l.quantity,
            })),
          })
          window.location.assign(
            withDiscount(checkoutHref(rapido.checkoutUrl), cuponDelCarrito())
          )
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e)
          console.error("[cart] buyNowVarios falló:", e)
          showToast(`No se pudo iniciar el pago: ${msg}`, "error")
        }
      })
    },
    [cuponDelCarrito, showToast]
  )

  const updateLine = useCallback(
    (lineId: string, quantity: number) => {
      const id = cartIdRef.current
      if (!id) return
      startTransition(async () => {
        try {
          const updated = await clientUpdateLines(id, [{ id: lineId, quantity }])
          persistYSincronizar(updated)
        } catch (e) {
          console.error("[cart] updateLine falló:", e)
        }
      })
    },
    [persistYSincronizar]
  )

  const setLineSize = useCallback(
    (lineId: string, size: string) => {
      const id = cartIdRef.current
      if (!id) return
      startTransition(async () => {
        try {
          const updated = await clientUpdateLines(id, [
            { id: lineId, attributes: [{ key: SIZE_ATTR, value: size }] },
          ])
          persistYSincronizar(updated)
        } catch (e) {
          console.error("[cart] setLineSize falló:", e)
        }
      })
    },
    [persistYSincronizar]
  )

  const removeLine = useCallback(
    (lineId: string) => {
      const id = cartIdRef.current
      if (!id) return
      startTransition(async () => {
        try {
          const updated = await clientRemoveLines(id, [lineId])
          persistYSincronizar(updated)
        } catch (e) {
          console.error("[cart] removeLine falló:", e)
        }
      })
    },
    [persistYSincronizar]
  )

  const updateAttributes = useCallback(
    (attributes: Array<{ key: string; value: string }>) => {
      const id = cartIdRef.current
      if (!id) return
      startTransition(async () => {
        try {
          const updated = await clientUpdateAttributes(id, attributes)
          persistYSincronizar(updated)
        } catch (e) {
          console.error("[cart] updateAttributes falló:", e)
        }
      })
    },
    [persistYSincronizar]
  )

  // Modelo de UN código a la vez (lo estándar para un promo). Reemplaza los
  // códigos por [code]; si Shopify no lo acepta (applicable:false), lo limpia
  // para no dejar basura en el carrito y devuelve un mensaje.
  const applyDiscount = useCallback(
    async (code: string): Promise<{ ok: boolean; message?: string }> => {
      const id = cartIdRef.current
      const trimmed = code.trim()
      if (!id) return { ok: false, message: "Agrega productos antes de usar un código." }
      if (!trimmed) return { ok: false, message: "Escribe un código." }
      try {
        const updated = await clientUpdateDiscountCodes(id, [trimmed])
        const applied = updated.discountCodes.find(
          (d) => d.code.toLowerCase() === trimmed.toLowerCase()
        )
        if (!applied || !applied.applicable) {
          const cleared = await clientUpdateDiscountCodes(id, [])
          // Vaciar la lista también se llevó el código del cinto: que el
          // servidor lo reponga si sigue correspondiendo.
          persistYSincronizar(cleared)
          return { ok: false, message: "Código no válido o no aplica a tu carrito." }
        }
        persistYSincronizar(updated)
        clearPendingDiscount() // ya vive en el carrito; no necesitamos el pendiente
        return { ok: true }
      } catch (e) {
        return {
          ok: false,
          message: e instanceof Error ? e.message : "No se pudo aplicar el código.",
        }
      }
    },
    [persistYSincronizar]
  )

  const removeDiscount = useCallback(() => {
    const id = cartIdRef.current
    if (!id) return
    startTransition(async () => {
      try {
        const updated = await clientUpdateDiscountCodes(id, [])
        persistYSincronizar(updated)
        clearPendingDiscount()
      } catch (e) {
        console.error("[cart] removeDiscount falló:", e)
      }
    })
  }, [persistYSincronizar])

  const itemCount = ready ? (cart?.totalQuantity ?? 0) : 0

  return (
    <CartContext.Provider
      value={{
        cart,
        ready,
        isPending,
        isOpen,
        openCart,
        closeCart,
        toggleCart,
        addItem,
        addItems,
        pagarConMercadoPago,
        buyNowVarios,
        buyNow,
        setLineSize,
        updateLine,
        removeLine,
        updateAttributes,
        applyDiscount,
        removeDiscount,
        itemCount,
        lastAdded,
        toast,
        showToast,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error("useCart() debe usarse dentro de <CartProvider>")
  return ctx
}
