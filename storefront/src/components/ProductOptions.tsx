"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useOfertaCaducada } from "@/lib/ofertas/caducidad"
import { BotonMercadoPago } from "@/components/BotonMercadoPago"
import { useMercadoPago, useMercadoPagoPublico } from "@/lib/mercadopago/contexto"
import { createPortal } from "react-dom"
import Image from "next/image"
import { useCart } from "./CartProvider"
import { usePDPVariant } from "./PDPVariantContext"
import { ColorSwatch } from "./ColorSwatch"
import { SizeFinder } from "./SizeFinder"
import { NotaAjuste, NotaCinto } from "./PDPNotasTalla"
import { formatSizeWithUs, usaEscalaDeCalzado } from "@/lib/sizes"
import { formatMoney } from "@/lib/utils"
import { COLOR_OPTION_NAMES, hayVarianteDisponible } from "@/lib/pdp/variants"
import type { Product } from "@/lib/shopify/types"
import { useT } from "@/lib/i18n/context"
import { isMX } from "@/lib/market"
import { LocalizedLink as Link } from "@/components/LocalizedLink"
import { useAltoTeaserKlaviyo } from "@/lib/klaviyo/teaser"
import { OpcionesCompra, type Eleccion } from "@/components/OpcionesCompra"
import { PaymentIcons } from "@/components/PaymentIcons"
import { lineaDe, tallasDe } from "@/lib/combos"
import type { Pieza } from "@/lib/combos"

const SIZE_OPTION_NAMES = ["Talla", "Talla del calzado", "Size"]

/**
 * ProductOptions — selector de Color + Talla + Agregar al carrito.
 *
 * Talla "indistinta": la muestra tanto si es VARIANTE (opción del producto)
 * como si viene del metacampo de categoría `shopify.shoe-size` (cuando la
 * talla NO se cargó como variante). En el segundo caso, al agregar al carrito
 * la talla elegida se guarda como ATRIBUTO de la línea/pedido para que la
 * tienda sepa qué talla surtir.
 *
 * No pre-seleccionamos talla: el cliente debe elegirla. Si toca "Agregar" sin
 * talla, se le avisa y hacemos scroll al selector.
 */

type Props = {
  product: Product
}

function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
}

function isColorOption(name: string): boolean {
  return COLOR_OPTION_NAMES.includes(normalize(name))
}

function isSizeOption(name: string): boolean {
  return SIZE_OPTION_NAMES.includes(name) || normalize(name).includes("talla")
}

/**
 * ¿Esta medida es de CINTURÓN? Solo importa en una ficha con varias tallas —un
 * combo—, para colgarle a cada rejilla la nota que le toca: la de la cintura
 * ("dos pulgadas sobre el pantalón") o la del empeine.
 */
function esMedidaDeCinto(name: string): boolean {
  return normalize(name).includes("cintur")
}

export function ProductOptions({
  product,
  hermanosPromo,
  cintosPromo,
}: Props & {
  /** Los otros botines del "2º al 50%", ya sin este. Llegan de la página. */
  hermanosPromo?: Pieza[]
  /** Los cintos etiquetados para "cinto a mitad llevando botas". */
  cintosPromo?: Pieza[]
}) {
  const t = useT()
  const { addItem, addItems, buyNow, buyNowVarios, isPending, itemCount, pagarConMercadoPago } =
    useCart()
  const { esconderShopify: mpEsconde } = useMercadoPago()
  // Mercado Pago cobrando Y a la vista del público (ver contexto.tsx).
  const mpCobra = useMercadoPagoPublico()
  /* ¿ESTO SE MIDE EN NÚMEROS DE CALZADO?
   *
   * Las chamarras son S/M/L/XL/XXL y no pasan por la escala mexicana ni se
   * convierten a US. Tres piezas de esta ficha dan por hecho que lo que se
   * vende es un par de botas y en una chamarra estorban o mienten: la línea
   * "MX · US · Guía de tallas", el buscador de talla por el pie, y la nota
   * del empeine. `usaEscalaDeCalzado` ya distingue (botas y combos sí; ropa,
   * cintos y sombreros no), así que no hay una excepción escrita para
   * chamarras: lo que no es calzado se comporta igual. */
  const esCalzado = usaEscalaDeCalzado(product.productType)
  const { selection, setOption, activeVariant } = usePDPVariant()

  // Handle del metaobject "Sexo objetivo" — para conversión MX→US.
  const genderHandle =
    product.targetGender?.references?.edges?.[0]?.node?.handle ?? null

  /** Los cintos se miden en pulgadas y con otra regla. Ver NotaCinto. */
  const esCinturon = (product.productType ?? "").toLowerCase().includes("cintur")

  /**
   * ¿La talla viene como VARIANTE (opción del producto)? Y OJO: PUEDEN SER DOS.
   *
   * Un combo (bota + cinturón en un solo producto, ver /combos) trae "Talla de
   * bota" Y "Talla del cinturón": 15 × 7 = 105 variantes. Antes esto buscaba
   * la PRIMERA opción de talla y las demás caían en `variantOptions`, con la
   * rejilla de color. Se pintaban las dos, sí, pero `needsSize` solo vigilaba
   * la primera: quien elegía su talla de bota y tocaba comprar se encontraba
   * el botón APAGADO diciendo "combinación no disponible" —porque sin la talla
   * del cinturón no hay variante que resolver— sin que nada le dijera que le
   * faltaba la segunda medida. Callejón sin salida en la única pantalla donde
   * se decide la compra.
   *
   * Ahora se exigen TODAS: el guardia de talla no deja comprar hasta que las
   * dos están elegidas, y mientras falte alguna el botón dice "selecciona tu
   * talla" y salta al selector, igual que con una.
   */
  const sizeOptions = useMemo(
    () => product.options.filter((o) => isSizeOption(o.name)),
    [product.options]
  )
  const sizeOption = sizeOptions[0] ?? null

  // Si NO, leemos las tallas del metacampo shopify.shoe-size (labels), en
  // orden numérico (22, 22.5, 23, …).
  const metaSizes = useMemo<string[]>(() => {
    if (sizeOption) return []
    const refs = product.shoeSizes?.references?.edges ?? []
    const labels = refs
      .map((e) => e.node.fields.find((f) => f.key === "label")?.value ?? null)
      .filter((v): v is string => !!v)
    return [...labels].sort((a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0))
  }, [sizeOption, product.shoeSizes])

  const hasSizes = !!sizeOption || metaSizes.length > 0

  // Tono de cada color de esta ficha (custom.colores), si lo tiene.
  const tonos = useMemo<Record<string, string>>(() => {
    try {
      const v = product.colores?.value
      return v ? (JSON.parse(v) as Record<string, string>) : {}
    } catch {
      return {}
    }
  }, [product.colores])

  // Talla elegida cuando viene del metacampo (estado local, no es variante).
  const [metaSize, setMetaSize] = useState<string | null>(null)
  const [showSizeError, setShowSizeError] = useState(false)
  const sizeRef = useRef<HTMLDivElement>(null)

  // Con dos tallas hacen falta LAS DOS. Con una, esto es exactamente lo de
  // antes.
  const sizeSelected = sizeOption
    ? sizeOptions.every((o) => !!selection[o.name])
    : metaSize !== null
  const needsSize = hasSizes && !sizeSelected

  // Producto de una sola variante SIN tallas de ningún tipo → nada que elegir.
  const isDefaultOnly =
    !hasSizes &&
    product.variants.length === 1 &&
    product.variants[0].selectedOptions.every(
      (o) => o.value.toLowerCase() === "default title"
    )

  // Variante a comprar: si la talla es variante → la que resuelve la selección;
  // si no → la única variante del producto (la talla va como atributo).
  // Sin talla-variante, la variante la decide el COLOR elegido (fichas que juntan
  // varios colores en una). Antes era siempre variants[0]: elegir Negro metía
  // Café al carrito.
  const purchaseVariant = sizeOption
    ? activeVariant
    : activeVariant ?? product.variants[0] ?? null
  const isAvailable = purchaseVariant?.availableForSale ?? false
  // "Combinación no disponible": aplica solo a productos con talla-variante,
  // cuando ya se eligió talla pero esa combinación no existe.
  const isUnknownCombo = !!sizeOption && sizeSelected && !activeVariant

  // AGOTADO SIN ESPERAR A LA TALLA. Cuando la talla es atributo (metacampo
  // shoe-size) o la ficha entera está sin existencias, la disponibilidad no
  // depende de qué talla se elija: la dice la variante que se compraría (o el
  // color elegido). Antes todo colgaba de `!needsSize && !isAvailable`, así que
  // una bota agotada en Shopify abría con selector de talla y "Comprar ahora"
  // y solo confesaba el agotado después de tocar una talla (2026-11-03).
  const agotado = !product.availableForSale || (!sizeOption && !isAvailable)

  // Opciones de variante que NO son talla (color, etc.) ni la "Title" default.
  // `sizeOptions` y no `sizeOption`: con dos tallas, la segunda iba aquí y se
  // pintaba junto al color, lejos de su pareja y fuera del guardia de talla.
  const variantOptions = product.options.filter(
    (o) => !sizeOptions.includes(o) && normalize(o.name) !== "title"
  )

  const selectMetaSize = (value: string) => {
    setMetaSize(value)
    setShowSizeError(false)
  }

  // === Sticky mobile bar ===
  const ctaRef = useRef<HTMLButtonElement>(null)
  const altoTeaser = useAltoTeaserKlaviyo()
  const [showSticky, setShowSticky] = useState(false)
  // Confirmación optimista: el botón dice "✓ Agregado" en el mismo clic. La
  // ida y vuelta a Shopify tarda ~800 ms y ese silencio era lo que hacía dudar
  // si el clic entró. Si Shopify falla, el toast rojo lo dice igual.
  const [justAdded, setJustAdded] = useState(false)
  const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Clic sin talla: además del aviso junto al selector, el propio botón tocado
  // dice "Selecciona tu talla" un momento. Antes la única respuesta era una
  // frase chica tres elementos más arriba, y el clic parecía no hacer nada.
  const [sizeNudge, setSizeNudge] = useState(false)
  const nudgeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => {
    if (addedTimer.current) clearTimeout(addedTimer.current)
    if (nudgeTimer.current) clearTimeout(nudgeTimer.current)
  }, [])

  // Un solo gesto para los dos botones: enciende el selector, lo trae al
  // frente (start, no center: en escritorio "center" apenas movía 16 px) y
  // hace que el botón responda.
  const pedirTalla = () => {
    setShowSizeError(true)
    setSizeNudge(true)
    if (nudgeTimer.current) clearTimeout(nudgeTimer.current)
    nudgeTimer.current = setTimeout(() => setSizeNudge(false), 1600)
    sizeRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])

  useEffect(() => {
    const el = ctaRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => setShowSticky(!entry.isIntersecting),
      { threshold: 0, rootMargin: "0px 0px -10px 0px" }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  /** Qué se compra de ESTA ficha: variante por talla, o variante única con la
   *  talla como atributo de línea. Null si no hay nada comprable. */
  const lineaPrincipal = ():
    | { merchandiseId: string; attributes?: Array<{ key: string; value: string }> }
    | null => {
    if (sizeOption) {
      return activeVariant?.availableForSale ? { merchandiseId: activeVariant.id } : null
    }
    if (metaSizes.length > 0 && metaSize) {
      const v = purchaseVariant
      return v?.availableForSale
        ? { merchandiseId: v.id, attributes: [{ key: "Talla", value: metaSize }] }
        : null
    }
    return purchaseVariant?.availableForSale ? { merchandiseId: purchaseVariant.id } : null
  }

  const handleAdd = () => {
    if (isPending || agotado) return
    if (needsSize) { pedirTalla(); return }
    if (faltaTallaDeOferta) return
    const marcar = () => {
      setJustAdded(true)
      if (addedTimer.current) clearTimeout(addedTimer.current)
      addedTimer.current = setTimeout(() => setJustAdded(false), 2000)
    }
    // Lo marcado en las ofertas entra EN LA MISMA llamada: dos `addItem`
    // seguidos se pisan (ver addItems en CartProvider).
    const linea = lineaPrincipal()
    if (!linea) return
    marcar()
    if (extras.length) addItems([linea, ...extras])
    else addItem(linea.merchandiseId, 1, linea.attributes)
  }

  // Comprar ahora — mismo guardia de talla y misma resolución de línea que
  // handleAdd; lo único distinto es a dónde va el par (checkout, no carrito).
  const handleBuyNow = () => {
    if (isPending || agotado) return
    if (needsSize) { pedirTalla(); return }
    if (faltaTallaDeOferta) return
    const linea = lineaPrincipal()
    if (!linea) return
    if (extras.length) buyNowVarios([linea, ...extras])
    else buyNow(linea.merchandiseId, linea.attributes)
  }

  /* PAGAR POR MERCADO PAGO DESDE LA FICHA — agrega Y LUEGO va a pagar.
   *
   * Antes este botón era un enlace a /pago/datos y nada más. Como el cobro
   * por Mercado Pago lee el CARRITO de verdad (no un carrito desechable como
   * «Comprar ahora»), quien lo tocaba sin haber agregado antes llegaba a
   * «Tu carrito está vacío»: el botón de pago principal de México terminaba
   * en un callejón sin salida. Lo cazó el dueño el 2026-12-21.
   *
   * Mismos guardias que los otros dos botones —talla obligatoria, combo
   * agotado, piezas del conjunto— porque es la misma compra; lo único
   * distinto es a dónde va después. */
  const irAMercadoPago = (destino: string) => {
    if (isPending || agotado) return
    if (needsSize) { pedirTalla(); return }
    if (faltaTallaDeOferta) return
    const linea = lineaPrincipal()
    if (!linea) return
    pagarConMercadoPago(extras.length ? [linea, ...extras] : [linea], destino)
  }

  // Rótulos fijos aunque falte talla: con dos botones, repetir "Selecciona tu
  // talla" en ambos no distingue nada, y el clic ya avisa y hace scroll. El
  // aviso como rótulo se conserva solo en la barra pegajosa (un solo botón).
  /**
   * EL PRECIO DE ESTA BOTA, EL QUE COBRA LA CAJA.
   *
   * De aquí salen cuatro cosas: el "Solo la bota $X", el total del conjunto
   * bota+cinto, el rótulo de "Comprar ahora · $X" y el precio base de las
   * tiras de oferta. Las cuatro tienen que decir lo mismo que el precio de
   * arriba de la ficha y que el carrito.
   *
   * Lo destapó una prueba del 2026-11-10: con el descuento ya visible, la
   * ficha de La Bandida decía $3,709.30 arriba y "Solo la bota $5,299" tres
   * centímetros más abajo. Dos precios para la misma bota en la misma
   * pantalla, y el bueno era el de arriba.
   */
  /**
   * EL CANDADO DEL CIERRE. Las cuatro cosas que cuelgan de aqui —"Solo la bota
   * $X", el total del conjunto, el rotulo del boton y el precio base de las
   * tiras— tienen que volver a precio de lista en cuanto la campaña muera, y
   * tambien la BARRA FIJA DEL TELEFONO, que sale de este mismo precio y es la
   * que de verdad ve quien compra desde el movil. Se apaga la fuente, igual
   * que en ProductCard. Ver lib/ofertas/caducidad.ts.
   */
  const ofertaCaducada = useOfertaCaducada()
  const oferta =
    product.availableForSale && !ofertaCaducada ? (product.oferta ?? null) : null
  const price = oferta
    ? {
        amount: String(oferta.paga),
        currencyCode: product.priceRange.minVariantPrice.currencyCode,
      }
    : product.priceRange.minVariantPrice

  /**
   * Esta bota, como la ve el conjunto "bota + cinto" de las tiras de oferta.
   *
   * La variante y la talla se resuelven igual que en handleAdd —variante por
   * talla, o variante única con la talla como atributo—, para que lo que entra
   * al carrito desde la tira sea exactamente lo mismo que entra desde el botón.
   */
  /**
   * Las dos ofertas, marcadas aquí y no dentro de cada tira: lo marcado tiene
   * que viajar con el botón principal, que es el único botón de compra que
   * queda en la ficha ("todo debe ser a la comprar ahora").
   */
  const [ofertaPar, setOfertaPar] = useState<Eleccion>(null)

  const hermanos = hermanosPromo ?? []
  const cintos = cintosPromo ?? []

  /** Los grupos que se ofrecen, en el orden en que se leen: primero el añadido
   *  barato (el cinto), después el caro (el segundo par). */
  const grupos = [
    { id: "cinto", etiqueta: "opciones.cinto", pregunta: "tira.cinto.instruccion", productos: cintos, descuentoPct: 50 },
    { id: "par", etiqueta: "opciones.par", pregunta: "tira.par.instruccion", productos: hermanos, descuentoPct: 50 },
  ]

  const grupoElegido = grupos.find((g) => g.id === ofertaPar?.grupo) ?? null
  const piezaElegida = grupoElegido?.productos.find((p) => p.handle === ofertaPar?.handle) ?? null

  // Lo añadido, ya como línea de carrito. Sin talla elegida no hay línea: el
  // botón lo dice y no deja comprar.
  const faltaTallaDeOferta =
    !!piezaElegida && tallasDe(piezaElegida).length > 0 && !ofertaPar?.talla
  const lineaExtra =
    piezaElegida && !faltaTallaDeOferta ? lineaDe(piezaElegida, ofertaPar?.talla ?? null) : null
  const extras = lineaExtra ? [lineaExtra] : []

  const totalConOfertas =
    parseFloat(price.amount) +
    (piezaElegida
      ? parseFloat(piezaElegida.priceRange.minVariantPrice.amount) * 0.5
      : 0)

  /* EL BOTÓN LLEVA EL TOTAL cuando hay ofertas marcadas: es la única señal de
     que lo de arriba entra en la compra, ahora que las tiras no tienen botón
     propio. Sin esto, marcar un cinto no cambiaría nada a la vista. */
  const buyLabel = agotado
    ? t("card.soldOut")
    : sizeNudge
    ? t("pdp.selectSize")
    : faltaTallaDeOferta
    ? t("tira.eligeTalla")
    : extras.length > 0 && !needsSize
    ? `${t("pdp.buyNow")} · ${formatMoney(String(totalConOfertas), price.currencyCode)}`
    : isPending
    ? t("pdp.buying")
    : isUnknownCombo
      ? t("pdp.comboUnavailable")
      : !needsSize && !isAvailable
        ? t("card.soldOut")
        : t("pdp.buyNow")

  const ctaLabel = agotado
    ? t("card.soldOut")
    : sizeNudge
    ? t("pdp.selectSize")
    : faltaTallaDeOferta
    ? t("tira.eligeTalla")
    : justAdded
    ? t("pdp.added")
    : isPending
    ? t("pdp.adding")
    : isUnknownCombo
      ? t("pdp.comboUnavailable")
      : !needsSize && !isAvailable
        ? t("card.soldOut")
        : t("pdp.addToCart")

  /* LA BARRA DEL MÓVIL NO PUEDE SALTARSE EL CARRITO.
   *
   * Lo reportó el dueño el 2026-12-19 así: «no funciona el carrito de compras,
   * ahora solo dice comprar ahora». El carrito funcionaba; el problema era
   * esta barra. En un teléfono, al bajar en la ficha, es lo ÚNICO que queda
   * encima de la navegación, y su botón «Comprar ahora» hace dos cosas que
   * nadie espera de la única acción visible en pantalla:
   *
   *   · NO usa el carrito. `buyNow` arma un carrito nuevo y desechable con
   *     solo el par de esta ficha. Quien ya llevaba tres botas dentro y toca
   *     ahí paga UNA, y las otras dos se le quedan guardadas sin aviso.
   *   · Va derecho al checkout de Shopify, o sea que en México es la puerta
   *     de atrás al cobro que se supone que hace Mercado Pago.
   *
   * Con Mercado Pago vivo, entonces, la barra agrega al carrito —y cuando ya
   * hay algo dentro se quita y deja salir al minicarrito, que sí habla del
   * carrito de verdad (ver MiniCarrito: las dos condiciones son la misma y
   * salen del mismo contexto, así que nunca se encinan).
   *
   * Donde Mercado Pago no cobra (el sitio en dólares) la barra se queda como
   * estaba: ahí «Comprar ahora» es el camino corto de siempre y no hay otra
   * caja con la que competir. */
  const barraAgrega = mpCobra || mpEsconde
  const barraCedeAlCarrito = mpCobra && itemCount > 0

  const stickyCtaLabel = agotado
    ? t("card.soldOut")
    : sizeNudge
    ? t("pdp.selectSize")
    : isPending
    ? "…"
    : needsSize
      ? t("pdp.chooseSize")
      : isUnknownCombo
        ? t("pdp.unavailable")
        : !isAvailable
          ? t("card.soldOut")
          : barraAgrega
            ? justAdded
              ? t("pdp.added")
              : t("pdp.agregarCorto")
            : t("pdp.buyNow")

  // El botón se deshabilita solo cuando NO falta talla y aun así no se puede
  // comprar (agotado / combinación inexistente). Si falta talla lo dejamos
  // habilitado para poder avisar al hacer clic.
  const ctaDisabled =
    isPending || agotado || (!needsSize && (!isAvailable || isUnknownCombo))

  // Botón de talla reusable (variante o metacampo comparten estilo).
  //
  // Rectángulo de 44px de lado, que es el objetivo táctil mínimo: la píldora
  // de antes medía 36 y en móvil se fallaba el toque. En México la etiqueta
  // llega como "24 · US 7" y se parte en dos renglones —MX arriba, US abajo—
  // porque la conversión es justo lo que el comprador está buscando; en el
  // build de Estados Unidos formatSizeWithUs devuelve solo "US 7" y entonces
  // el chip queda de un renglón, sin hueco. Un cinturón no pasa por la escala
  // de calzado (usaEscalaDeCalzado), así que ahí tampoco hay segundo renglón.
  //
  // `tipoEscala` ES POR REJILLA, NO POR PRODUCTO, y en un combo es lo único que
  // separa una talla de la otra: la de bota pasa por la escala del producto
  // ("28" → "US 9" en el sitio en dólares) y la de cinturón entra con `null`,
  // porque está en pulgadas y convertirla la volvería "US 17".
  const sizeButton = (
    value: string,
    active: boolean,
    available: boolean,
    onClick: () => void,
    tipoEscala: string | null = product.productType
  ) => {
    const [arriba, abajo] = formatSizeWithUs(
      value,
      genderHandle,
      tipoEscala
    ).split(" · ")
    return (
      <button
        key={value}
        type="button"
        onClick={onClick}
        aria-pressed={active}
        disabled={!available && !active}
        /* MISMA CASILLA EN LOS DOS MERCADOS. En México la talla llega en dos
             renglones ("25 / US 6") y en Estados Unidos en uno ("US 6"), así que
             la casilla medía 54px de alto allá y 44 aquí: la misma ficha se veía
             distinta según el sitio, y el dueño lo notó (2026-10-04). Con el
             alto fijo, el renglón único se centra en la misma caja y las dos
             rejillas se leen igual. El ancho sí puede variar: "US 10.5" ocupa
             más que "27", y forzarlo dejaría huecos raros. */
          className={`flex min-h-[54px] min-w-[3.25rem] flex-col items-center justify-center gap-0.5 rounded-boton border px-3 py-1.5 leading-none whitespace-nowrap transition-colors duration-[180ms] ${
          active
            ? "border-text bg-text text-bg"
            : available
              ? "border-border text-text hover:border-text"
              : "border-border text-text-muted line-through cursor-not-allowed"
        }`}
      >
        <span className="text-sm font-medium">{arriba}</span>
        {abajo && (
          <span className={`nota ${active ? "text-bg/75" : ""}`}>{abajo}</span>
        )}
      </button>
    )
  }

  const stickyBar = (
    <div
      role="region"
      aria-label={t("pdp.actionsLabel")}
      className={`md:hidden fixed inset-x-0 bottom-[calc(var(--barra-inferior)+var(--kl-teaser,0px))] z-40 bg-bg border-t border-border transition-transform duration-[180ms] ${
        showSticky ? "translate-y-0" : "translate-y-full pointer-events-none"
      }`}
      style={
        {
          paddingBottom: "env(safe-area-inset-bottom)",
          // Mismo motivo que en el minicarrito: el teaser de Klaviyo se pega
          // abajo con z-index 90000 y taparía el botón de compra.
          "--kl-teaser": altoTeaser ? `${altoTeaser}px` : undefined,
        } as React.CSSProperties
      }
    >
      <div className="flex items-center gap-3 p-3">
        {product.featuredImage ? (
          <div className="plato w-12 h-12 flex-shrink-0">
            <Image src={product.featuredImage.url} alt="" fill sizes="48px" />
          </div>
        ) : null}
        <div className="flex-1 min-w-0">
          <p className="text-xs text-text font-medium truncate leading-tight">
            {product.title}
          </p>
          <p className="precio text-sm text-text mt-0.5">
            {formatMoney(price.amount, price.currencyCode)}
          </p>
        </div>
        {/* Ver `barraAgrega` arriba: con Mercado Pago vivo esta barra agrega
            al carrito; el atajo al checkout de Shopify era un cobro por fuera
            del carrito Y por fuera de Mercado Pago. */}
        <button
          type="button"
          onClick={barraAgrega ? handleAdd : handleBuyNow}
          disabled={ctaDisabled}
          aria-busy={isPending}
          /* El rótulo que lee un lector de pantalla tiene que ser el mismo
             que el de la pantalla: decía "Comprar ahora" sobre un botón que
             ya agregaba al carrito. */
          aria-label={barraAgrega ? t("pdp.addToCart") : buyLabel}
          className="btn whitespace-nowrap"
        >
          {stickyCtaLabel}
        </button>
      </div>
    </div>
  )

  return (
    <div className="space-y-6">
      {/* Opciones de variante que NO son talla (color, etc.) */}
      {variantOptions.map((option) => {
        const isColor = isColorOption(option.name)
        const labelTitle = isColor ? t("filters.color") : option.name
        const currentValue = selection[option.name]

        return (
          <div key={option.id}>
            <p className="eyebrow text-text-muted text-xs mb-3">
              {labelTitle}
              {currentValue && (
                <span className="ml-2 text-text normal-case tracking-normal font-medium">
                  {currentValue}
                </span>
              )}
            </p>
            <div className={`flex flex-wrap ${isColor ? "gap-4" : "gap-2"}`}>
              {option.values.map((value) => {
                const candidateSel = { ...selection, [option.name]: value }
                // Mismo criterio que en las tallas: un color no está agotado
                // por que no se haya elegido la talla todavía.
                const candidateAvailable = hayVarianteDisponible(product, candidateSel)
                const isActive = currentValue === value

                if (isColor) {
                  return (
                    <ColorSwatch
                      key={value}
                      value={value}
                      hex={tonos[value]}
                      isActive={isActive}
                      isAvailable={candidateAvailable}
                      onClick={() => setOption(option.name, value)}
                    />
                  )
                }
                return sizeButton(value, isActive, candidateAvailable, () =>
                  setOption(option.name, value)
                )
              })}
            </div>
          </div>
        )
      })}

      {/* Selector de TALLA unificado (variante o metacampo shopify.shoe-size) */}
      {hasSizes && (
        // scroll-mt = alto del cromo fijo más aire. Es a donde salta el aviso
        // de talla, y si se queda corto el rótulo "TALLA" aterriza DEBAJO de la
        // cabecera: el comprador ve el aviso rojo pero no lo que se le quería
        // enseñar. En escritorio el cromo mide 108px (36 de avisos + 72 de
        // cabecera); en un teléfono de 360-390 el aviso se parte en dos
        // renglones y sube a ~140, medido en el navegador.
        <div ref={sizeRef} className="scroll-mt-[156px] md:scroll-mt-[124px]">
          {/* UNA REJILLA POR CADA TALLA QUE PIDA EL PRODUCTO.
              Con una —el caso de las 113 botas y de los cinturones— esto pinta
              exactamente lo de siempre: rótulo "TALLA", el aviso y la rejilla.
              Con dos —un combo— cada rejilla lleva el nombre que trae de
              Shopify ("Talla de bota", "Talla del cinturón"), porque "TALLA"
              dos veces no distingue nada, y el aro rojo marca LA QUE FALTA, no
              siempre la primera. */}
          {sizeOption
            ? sizeOptions.map((opcion, i) => {
                const varias = sizeOptions.length > 1
                const elegida = selection[opcion.name]
                const faltaEsta = showSizeError && !elegida
                const deCinto = esMedidaDeCinto(opcion.name)
                // En pulgadas no se convierte nada. Ver sizeButton.
                const tipoEscala = deCinto ? null : product.productType
                return (
                  <div key={opcion.id} className={i > 0 ? "mt-6" : ""}>
                    <p className={`eyebrow text-xs mb-3 ${faltaEsta ? "text-terracotta" : "text-text-muted"}`}>
                      {varias ? t(deCinto ? "pdp.tallaCinto" : "pdp.tallaBota") : t("filters.size")}
                      {elegida && (
                        <span className="ml-2 text-text normal-case tracking-normal font-medium">
                          {formatSizeWithUs(elegida, genderHandle, tipoEscala)}
                        </span>
                      )}
                    </p>
                    {/* El aviso, una sola vez y arriba: es el que explica el
                        clic que no compró. */}
                    {i === 0 && showSizeError && needsSize && (
                      <p className="text-base font-semibold text-terracotta mb-3" role="alert">
                        {t("pdp.sizeError")} ↓
                      </p>
                    )}
                    <div className={`flex flex-wrap gap-2 rounded-sm transition-shadow ${faltaEsta ? "ring-2 ring-terracotta ring-offset-4 ring-offset-bg" : ""}`}>
                      {opcion.values.map((value) => {
                        const candidateSel = { ...selection, [opcion.name]: value }
                        /* LO QUE FALTA ELEGIR NO DESCARTA NADA. Con la
                           coincidencia exacta, en un combo —dos tallas— esta
                           línea apagaba TODOS los chips de las dos rejillas y
                           la ficha no se podía comprar. Ver
                           hayVarianteDisponible. */
                        const candidateAvailable = hayVarianteDisponible(product, candidateSel)
                        const isActive = elegida === value
                        return sizeButton(
                          value,
                          isActive,
                          candidateAvailable,
                          () => {
                            setOption(opcion.name, value)
                            setShowSizeError(false)
                          },
                          tipoEscala
                        )
                      })}
                    </div>
                    {/* CADA MEDIDA CON SU NOTA, cuando hay más de una.
                        En la ficha de un combo las dos rejillas van seguidas y
                        la nota común quedaba debajo de la del CINTURÓN
                        diciendo "si tienes el empeine alto, sube media talla":
                        un consejo de bota colgando de la medida de la cintura.
                        Con una sola talla no se pinta nada aquí y la nota sigue
                        donde siempre, abajo. */}
                    {varias && (deCinto ? <NotaCinto /> : <NotaAjuste />)}
                  </div>
                )
              })
            : (
              <>
                <p className={`eyebrow text-xs mb-3 ${showSizeError && needsSize ? "text-terracotta" : "text-text-muted"}`}>
                  {t("filters.size")}
                  {metaSize && (
                    <span className="ml-2 text-text normal-case tracking-normal font-medium">
                      {formatSizeWithUs(metaSize, genderHandle, product.productType)}
                    </span>
                  )}
                </p>
                {showSizeError && needsSize && (
                  <p className="text-base font-semibold text-terracotta mb-3" role="alert">
                    {t("pdp.sizeError")} ↓
                  </p>
                )}
                <div className={`flex flex-wrap gap-2 rounded-sm transition-shadow ${showSizeError && needsSize ? "ring-2 ring-terracotta ring-offset-4 ring-offset-bg" : ""}`}>
                  {metaSizes.map((value) =>
                    sizeButton(value, metaSize === value, !agotado, () =>
                      selectMetaSize(value)
                    )
                  )}
                </div>
              </>
            )}
          {genderHandle && esCalzado && (
            <p className="nota mt-2">
              {isMX ? "MX · US" : "US"} ·{" "}
              <Link
                href="/guia-tallas"
                className="text-leather underline underline-offset-4 transition-colors duration-[180ms] hover:text-text"
              >
                {t("help.sizeGuide")}
              </Link>
            </p>
          )}

          {/* Cómo queda el número, antes de elegirlo. Un cinto tiene su propia
              guía —dos pulgadas sobre el pantalón— y no tiene empeine, así que
              la nota de las botas ahí sobraba.

              Con VARIAS tallas ya se pintó una por rejilla, arriba, pegada a la
              medida que explica. */}
          {sizeOptions.length > 1 ? null : esCinturon ? (
            <NotaCinto />
          ) : esCalzado ? (
            <NotaAjuste />
          ) : null}

          {/* Buscador de talla (marca conocida / medir el pie) */}
          {esCalzado && <SizeFinder genderHandle={genderHandle} />}
        </div>
      )}

      {/* Región viva: anuncia Disponible/Agotado. */}
      {/* El verde esmeralda venía de otra paleta; el punto ya dice "disponible"
          sin necesidad de un quinto color. */}
      <div className="cuerpo empty:hidden" role="status" aria-live="polite">
        {(agotado || sizeSelected || isDefaultOnly) &&
          (isAvailable && !agotado ? (
            <span className="text-text inline-flex items-center gap-2">
              <span className="w-2 h-2 bg-text rounded-full inline-block" />
              {t("pdp.available")}
            </span>
          ) : (
            <span className="text-text-muted inline-flex items-center gap-2">
              <span className="w-2 h-2 bg-text-muted rounded-full inline-block" />
              {t("card.soldOut")}
            </span>
          ))}
      </div>

      {/* LAS OFERTAS, ENTRE LA TALLA Y EL BOTÓN. Aquí y no antes, porque quien
          abre la ficha viene a comprar ESTA bota y la oferta encima del
          selector le interrumpe lo que vino a hacer. Y aquí y no después de los
          botones, donde las puse en el intento anterior: "las tarjetas se ven
          después del agregar al carrito", dijo el dueño, y ahí no las ve nadie.
          Este es el hueco donde cae la mirada de quien ya eligió talla y
          todavía no ha pulsado.

          Van dentro de ProductOptions —y no en la página— porque el conjunto
          "bota + cinto" necesita la talla elegida y el aviso de "elige tu
          talla", y las dos cosas viven aquí.

          El 50% está escrito porque así están configurados los dos descuentos
          automáticos en Shopify. Si allá cambia el porcentaje, cambia aquí: el
          número no se puede leer desde la Storefront API. */}
      {/* UNA SOLA DECISIÓN: qué se lleva. Antes cada promoción tenía su caja y
          cada caja repetía "Solo la bota"; se podían marcar cosas que se
          contradecían. "Creo que esto es muy confuso", y lo era. */}
      {!agotado && (
        <OpcionesCompra
          precioBase={parseFloat(price.amount)}
          moneda={price.currencyCode}
          grupos={grupos}
          eleccion={ofertaPar}
          onEleccion={setOfertaPar}
        />
      )}

      {/* COMPRAR AHORA MANDA, agregar al carrito acompaña. Lo pidió el dueño
          (2026-09-28) y es coherente con esta tienda: aquí no se hace la compra
          semanal, se compra un par de botas, y el camino corto al checkout es
          el que él quiere empujar. Antes era al revés.

          El observador de la barra pegajosa se queda colgado del botón de
          comprar, que ahora es el principal: la barra que aparece al perderlo
          de vista ofrece justo esa acción. La lógica de los dos (guardia de
          talla, talla como atributo de línea) no cambia. */}
      {/* "Comprar ahora" va DERECHO al checkout de Shopify, asi que
          desaparece cuando Mexico cobra por Mercado Pago — encargo del dueño:
          alli el unico boton de pago debe ser el de Mercado Pago. Mientras se
          prueba (credenciales de prueba) NO se esconde: es la unica forma de
          comprar que cobra de verdad. */}
      {!mpEsconde && (
        <button
          ref={ctaRef}
          type="button"
          onClick={handleBuyNow}
          disabled={ctaDisabled}
          aria-busy={isPending}
          className="btn w-full"
        >
          {buyLabel}
        </button>
      )}
      {/* El observador de la barra pegajosa se cuelga de "Comprar ahora"; si
          ese boton no se pinta (Mexico cobrando por Mercado Pago), se cuelga
          de este, o la barra del movil no apareceria nunca. */}
      <button
        ref={mpEsconde ? ctaRef : undefined}
        type="button"
        onClick={handleAdd}
        disabled={ctaDisabled}
        aria-busy={isPending}
        className="btn btn-sec w-full"
      >
        {ctaLabel}
      </button>

      {/* Los medios de pago, pegados a los botones: es el momento en que el
          comprador se pregunta si esta tienda cobra de verdad. */}
      {/* MERCADO PAGO. Lleva a /pago/datos, que recoge la direccion y de ahi
          al cobro. En pruebas solo aparece con ?mp=prueba. */}
      <BotonMercadoPago className="mt-3" alPagar={irAMercadoPago} deshabilitado={ctaDisabled} />
      <PaymentIcons className="mt-3" />

      {mounted && !barraCedeAlCarrito ? createPortal(stickyBar, document.body) : null}
    </div>
  )
}
