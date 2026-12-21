"use client"

import Image from "next/image"
import { useState } from "react"
import { useCart } from "@/components/CartProvider"
import { PaymentIcons } from "@/components/PaymentIcons"
import { LogoMercadoPago } from "@/components/LogoMercadoPago"
import { LocalizedLink as Link } from "@/components/LocalizedLink"
import { T } from "@/components/T"
import { useLocale } from "@/lib/i18n/context"
import { NOMBRES_ESTADOS } from "@/lib/mercadopago/estados-mx"
import { formatMoney } from "@/lib/utils"

/**
 * Los datos de envío, antes de mandar al comprador a Mercado Pago.
 *
 * ── POR QUÉ HAY UN FORMULARIO AQUÍ ───────────────────────────────────────
 *
 * Checkout Pro cobra, pero no recoge la dirección. Sin esto el pedido llega a
 * Shopify sin a dónde mandarlo y hay que perseguir al cliente por WhatsApp,
 * que es justo lo que este sitio lleva meses quitando de en medio.
 *
 * ── LO QUE CAMBIÓ AL REHACERLO (2026-12-18) ──────────────────────────────
 *
 * La primera versión eran nueve campos en fila y un total suelto. El dueño
 * pidió que se viera más profesional, y mirándolo con sus ojos el problema no
 * era el acabado: era que **el cliente no veía qué estaba comprando** justo en
 * el momento de entregar el dinero. Un total sin nada al lado es exactamente
 * donde la gente se baja.
 *
 *   1. RESUMEN DEL PEDIDO, con foto, nombre, talla y precio por línea. Es la
 *      pieza que faltaba y la que más pesa: confirma que la talla elegida es
 *      la correcta antes de pagar, no después.
 *   2. DOS COLUMNAS en escritorio. Antes era una columna estrecha flotando en
 *      una página vacía; ahora el resumen acompaña al formulario y se queda
 *      pegado al hacer scroll.
 *   3. LOS CAMPOS EN DOS BLOQUES con título —quién eres, a dónde va—. Nueve
 *      casillas seguidas se leen como un trámite; dos grupos de cuatro y cinco
 *      se leen como dos preguntas.
 *   4. ESTILOS DEL SITIO, no inventados: `campo`, `plato-mini`, `precio-total`
 *      y la escala `display-*` ya existían. Un formulario con su propio look
 *      es lo que hace que una tienda parezca dos tiendas.
 *   5. FUERA LA FRASE REPETIDA: "envío gratis a toda la República" salía dos
 *      veces con veinte píxeles de diferencia.
 *
 * ── AQUÍ NO VIAJA NINGÚN PRECIO ──────────────────────────────────────────
 *
 * Al servidor se le manda el id del carrito y los nueve campos. Los importes
 * los relee él desde Shopify. Lo que se pinta aquí es para que el cliente lo
 * vea; lo que se cobra lo decide el servidor.
 */

type Campos = {
  nombre: string; apellido: string; correo: string; telefono: string
  calle: string; colonia: string; cp: string; ciudad: string; estado: string
}

const VACIO: Campos = {
  nombre: "", apellido: "", correo: "", telefono: "",
  calle: "", colonia: "", cp: "", ciudad: "", estado: "",
}

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/**
 * Las pantallas que NO son el formulario: cargando y carrito vacío.
 *
 * Misma tarjeta, mismo radio y misma sombra que el formulario, para que la
 * pantalla se vea terminada también cuando no hay nada que cobrar.
 */
function Aviso({
  texto,
  detalle,
  children,
}: {
  texto: string
  detalle: string
  children?: React.ReactNode
}) {
  return (
    <div className="caja-pago mx-auto max-w-md p-8 text-center sm:p-10">
      <span className="mx-auto mb-4 block w-8 text-text-subtle" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
          <path d="M3 6h18" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
      </span>
      <p className="cuerpo-l text-text">{texto}</p>
      <p className="nota mx-auto mt-2 max-w-xs">{detalle}</p>
      {children}
    </div>
  )
}

/** Candado. Dibujado y no emoji: un 🔒 cambia de cara en cada teléfono. */
function Candado({ className = "" }: { className?: string }) {
  return (
    <svg
      width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" className={`shrink-0 ${className}`}
    >
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  )
}
const ROJO = "#C8102E"

export function FormularioMercadoPago() {
  const { cart, ready } = useCart()
  const { t } = useLocale()
  const [campos, setCampos] = useState<Campos>(VACIO)
  const [errores, setErrores] = useState<Partial<Record<keyof Campos, string>>>({})
  const [enviando, setEnviando] = useState(false)
  const [fallo, setFallo] = useState<string | null>(null)

  const poner = (k: keyof Campos) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setCampos((c) => ({ ...c, [k]: e.target.value }))
    setErrores((x) => ({ ...x, [k]: undefined }))
  }

  function revisar(c: Campos): Partial<Record<keyof Campos, string>> {
    const e: Partial<Record<keyof Campos, string>> = {}
    if (!c.nombre.trim()) e.nombre = t("mp.faltaNombre")
    if (!c.apellido.trim()) e.apellido = t("mp.faltaApellido")
    if (!CORREO.test(c.correo.trim())) e.correo = t("mp.correoMal")
    if (c.telefono.replace(/\D/g, "").length !== 10) e.telefono = t("mp.telefonoMal")
    if (!c.calle.trim()) e.calle = t("mp.faltaCalle")
    if (!c.colonia.trim()) e.colonia = t("mp.faltaColonia")
    if (!/^\d{5}$/.test(c.cp.trim())) e.cp = t("mp.cpMal")
    if (!c.ciudad.trim()) e.ciudad = t("mp.faltaCiudad")
    if (!c.estado) e.estado = t("mp.faltaEstado")
    return e
  }

  async function enviar(ev: React.FormEvent) {
    ev.preventDefault()
    setFallo(null)
    const e = revisar(campos)
    setErrores(e)
    if (Object.keys(e).length > 0) {
      document.querySelector<HTMLElement>(`[name="${Object.keys(e)[0]}"]`)?.focus()
      return
    }
    if (!cart?.id) { setFallo(t("mp.carritoVacio")); return }
    setEnviando(true)
    try {
      const res = await fetch("/api/mercadopago/orden", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cartId: cart.id, comprador: campos }),
      })
      const datos = (await res.json()) as { checkout_url?: string; error?: string }
      if (!res.ok || !datos.checkout_url) {
        setFallo(datos.error ?? t("mp.falloGenerico"))
        setEnviando(false)
        return
      }
      // No se quita `enviando`: la pagina se va, y reactivar el boton un
      // instante antes invita a un segundo clic.
      window.location.assign(datos.checkout_url)
    } catch {
      setFallo(t("mp.falloGenerico"))
      setEnviando(false)
    }
  }

  /* LOS DOS ESTADOS QUE NO SON «UN FORMULARIO».
   *
   * Eran una frase gris suelta sobre el fondo, sin tarjeta y —el vacío— SIN
   * NINGUNA SALIDA. Quien entraba a esta URL con el carrito vacío (desde el
   * historial, una pestaña guardada de ayer, o cuando el carrito caduca) veía
   * un beige en blanco con un renglón de 12px y nada que tocar. El dueño miró
   * justo eso y entendió que el rediseño no se habia desplegado — y tenia
   * razon en lo que veia: esa pantalla no se habia rediseñado nunca.
   *
   * Ahora los dos llevan la misma tarjeta que el formulario, y el vacio lleva
   * la puerta que le faltaba. */
  if (!ready) return <Aviso texto={t("mp.cargando")} detalle={t("mp.cargandoTexto")} />
  if (!cart || cart.totalQuantity === 0)
    return (
      <Aviso texto={t("mp.carritoVacio")} detalle={t("mp.vacioTexto")}>
        <Link href="/products" className="btn boton-pago mt-5 h-12">
          {t("mp.volverTienda")}
        </Link>
      </Aviso>
    )

  const total = cart.cost?.totalAmount
  // Lo que el cupón le quita al pedido: el subtotal es antes y el total,
  // después. Los descuentos automáticos de producto no aparecen aquí porque
  // esos ya vienen descontados en la línea.
  const descuento = Number(
    Math.max(
      0,
      Number(cart.cost?.subtotalAmount?.amount ?? 0) - Number(total?.amount ?? 0)
    ).toFixed(2)
  )
  const cupones = (cart.discountCodes ?? []).filter((d) => d.applicable).map((d) => d.code)

  /** Un campo con su etiqueta, su error y su aviso a lectores de pantalla. */
  const campo = (
    k: keyof Campos,
    etiqueta: string,
    extra: React.InputHTMLAttributes<HTMLInputElement> = {}
  ) => (
    <label className="block">
      <span className="cuerpo mb-1.5 block font-medium text-text">{etiqueta}</span>
      <input
        name={k}
        value={campos[k]}
        onChange={poner(k)}
        aria-invalid={errores[k] ? true : undefined}
        aria-describedby={errores[k] ? `err-${k}` : undefined}
        /* El rojo del error lo pinta el CSS con [aria-invalid], no un style
           en linea: asi el aro de foco tambien sale rojo. Antes, al teclear
           encima del campo malo, el aviso se perdia de vista. */
        className="campo-pago"
        {...extra}
      />
      {errores[k] && (
        <span id={`err-${k}`} role="alert" className="nota mt-1.5 block font-semibold" style={{ color: ROJO }}>
          {errores[k]}
        </span>
      )}
    </label>
  )

  /** Rótulo de bloque: numerito + título, con la regla debajo. */
  const bloque = (n: string, titulo: string) => (
    <div className="mb-5 flex items-baseline gap-2.5 border-b border-border pb-2.5">
      <span
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-bg"
        style={{ backgroundColor: "var(--color-text)" }}
      >
        {n}
      </span>
      <h2 className="display-s">{titulo}</h2>
    </div>
  )

  return (
    /* `min-w-0` EN LOS DOS HIJOS, Y NO ES ADORNO: sin eso la pantalla de
       pago se salia por la derecha en un telefono —444px de contenido en 390
       de pantalla, con el total cortado en "$5,759.2…"—. Un hijo de rejilla
       trae `min-width:auto`, asi que no se encoge por debajo del ancho
       minimo de su contenido y estira la columna entera. Medido en vivo el
       2026-12-20. */
    <div className="grid gap-6 lg:grid-cols-5 lg:items-start lg:gap-8">
      {/* ── EL RESUMEN ────────────────────────────────────────────────────
          En el teléfono va ARRIBA: ver qué se compra antes de empezar a
          teclear es lo que hace que la gente teclee. En escritorio va a la
          derecha y se queda pegado al bajar. */}
      <aside className="min-w-0 lg:order-2 lg:col-span-2">
        <div className="caja-pago p-5 lg:sticky lg:top-8">
          {/* "Revisa tu pedido" y no "Tu pedido": aqui el titulo tiene un
              trabajo —pedirle al comprador que confirme la TALLA antes de
              pagar, no despues—. Y al lado, la unica puerta de vuelta:
              cambiar el pedido. Sin ella, quien ve una talla mal solo puede
              cerrar la pestaña. */}
          <div className="mb-4 flex items-baseline justify-between gap-3 border-b border-border pb-3">
            <h2 className="display-s">
              <T k="mp.revisaPedido" />
            </h2>
            <Link
              href="/cart"
              className="nota shrink-0 underline underline-offset-4 hover:text-text"
            >
              <T k="mp.editarCarrito" />
            </Link>
          </div>

          <ul className="m-0 list-none space-y-4 p-0">
            {cart.lines.map((l) => {
              const talla = l.attributes?.find((a) => /talla|size/i.test(a.key))?.value
              return (
                <li key={l.id} className="flex gap-3">
                  {l.merchandise.image?.url && (
                    <div className="plato plato-mini foto-pago h-16 w-[52px] shrink-0">
                      <Image
                        src={l.merchandise.image.url}
                        alt={l.merchandise.image.altText ?? l.merchandise.product.title}
                        width={104}
                        height={128}
                        sizes="52px"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    {/* Dos renglones, no puntos suspensivos. En el teléfono salía "El
                        Pantanal en Panz…" y esta tarjeta existe justo para que el
                        comprador confirme QUÉ está pagando. */}
                    <p className="nombre-producto text-text line-clamp-2">{l.merchandise.product.title}</p>
                    {talla && (
                      <p className="nota mt-0.5">
                        <T k="mp.talla" /> {talla}
                      </p>
                    )}
                    {l.quantity > 1 && <p className="nota">× {l.quantity}</p>}
                  </div>
                  <p className="precio shrink-0 text-sm text-text">
                    {formatMoney(l.cost.totalAmount.amount, l.cost.totalAmount.currencyCode)}
                  </p>
                </li>
              )
            })}
          </ul>

          <div className="mt-5 space-y-1.5 border-t border-border pt-4">
            {/* EL DESCUENTO DE PEDIDO, DICHO.
                Sin este renglón la pantalla enseñaba la bota a $7,199 y abajo
                un total de $6,479.10, sin una palabra que explicara la
                diferencia. Un total más bajo de lo que suman las cosas no
                tranquiliza: desconcierta, y justo donde hay que decidir.
                El cupón vive en el total del carrito y no en la línea (ver
                lib/mercadopago/carrito.ts), así que aquí se calcula igual:
                subtotal menos total. */}
            {descuento > 0 && (
              <div className="flex items-baseline justify-between gap-3">
                <span className="cuerpo text-text-muted">
                  <T k="mp.descuento" />
                  {cupones.length > 0 && (
                    <span className="nota ml-1.5">{cupones.join(", ")}</span>
                  )}
                </span>
                <span className="cuerpo font-semibold text-text">
                  −{formatMoney(String(descuento), total?.currencyCode ?? "MXN")}
                </span>
              </div>
            )}
            <div className="flex items-baseline justify-between">
              <span className="cuerpo text-text-muted">
                <T k="mp.envio" />
              </span>
              <span className="cuerpo font-semibold text-text">
                <T k="mp.gratis" />
              </span>
            </div>
            {total && (
              <div className="flex items-baseline justify-between pt-1">
                <span className="cuerpo font-medium text-text">
                  <T k="mp.total" />
                </span>
                <span className="precio precio-total text-text">
                  {formatMoney(total.amount, total.currencyCode)}
                </span>
              </div>
            )}
            <p className="nota text-right">
              <T k="mp.ivaIncluido" />
            </p>
          </div>
        </div>
      </aside>

      {/* ── EL FORMULARIO ─────────────────────────────────────────────── */}
      <form
        onSubmit={enviar}
        noValidate
        className="caja-pago min-w-0 p-5 sm:p-7 lg:order-1 lg:col-span-3"
      >
        <section className="mb-8">
          {bloque("1", t("mp.tusDatos"))}
          <div className="space-y-4">
            {/* Lado a lado TAMBIÉN en el teléfono. Son cuatro campos de dos
                palabras; apilados sumaban cuatro pantallazos de formulario, y
                cada renglón de más es gente que abandona a medio llenar. */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {campo("nombre", t("mp.nombre"), { autoComplete: "given-name" })}
              {campo("apellido", t("mp.apellido"), { autoComplete: "family-name" })}
            </div>
            {campo("correo", t("mp.correo"), { type: "email", inputMode: "email", autoComplete: "email" })}
            {campo("telefono", t("mp.telefono"), { type: "tel", inputMode: "tel", autoComplete: "tel", maxLength: 20 })}
          </div>
        </section>

        <section className="mb-8">
          {bloque("2", t("mp.aDonde"))}
          <div className="space-y-4">
            {campo("calle", t("mp.calle"), { autoComplete: "address-line1" })}
            {campo("colonia", t("mp.colonia"), { autoComplete: "address-line2" })}
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {campo("cp", t("mp.cp"), { inputMode: "numeric", maxLength: 5, autoComplete: "postal-code" })}
              {campo("ciudad", t("mp.ciudad"), { autoComplete: "address-level2" })}
            </div>
            <label className="block">
              <span className="cuerpo mb-1.5 block font-medium text-text">{t("mp.estado")}</span>
              <select
                name="estado"
                value={campos.estado}
                onChange={poner("estado")}
                aria-invalid={errores.estado ? true : undefined}
                className="campo-pago"
              >
                <option value="">{t("mp.eligeEstado")}</option>
                {NOMBRES_ESTADOS.map((e) => (
                  <option key={e} value={e}>{e}</option>
                ))}
              </select>
              {errores.estado && (
                <span role="alert" className="nota mt-1.5 block font-semibold" style={{ color: ROJO }}>
                  {errores.estado}
                </span>
              )}
            </label>
          </div>
        </section>

        {fallo && (
          <p
            role="alert"
            /* Redondeado y con fondo, como el resto de esta pantalla: un
               recuadro recto de borde rojo sobre tarjetas redondas se lee
               como un error del sitio, no como un aviso. */
            className="mb-4 rounded-[10px] border px-4 py-3 text-sm font-semibold"
            style={{ color: ROJO, borderColor: ROJO, background: "rgba(200,16,46,0.05)" }}
          >
            {fallo}
          </p>
        )}

        {/* EL BOTON DICE A DONDE VA, con el logotipo al lado. Un boton negro
            que solo dice "Continuar al pago" obliga a recordar en que caja
            estas; con la marca puesta, la siguiente pantalla —que es de
            Mercado Pago y no nuestra— deja de ser una sorpresa. */}
        <button type="submit" disabled={enviando} className="btn boton-pago h-14 w-full text-[1.0625rem]">
          {enviando ? t("mp.yendo") : t("mp.irAPagar")}
          {!enviando && <LogoMercadoPago className="ml-1 h-5 w-[30px]" />}
        </button>

        {/* LA CONFIANZA, COMO BLOQUE Y NO COMO LETRA CHICA GRIS.
            Antes esto eran dos renglones de 12px flotando bajo el boton. Es
            justo el momento en que alguien se pregunta si esta tienda cobra
            de verdad, y la respuesta merece su sitio: que no guardamos la
            tarjeta, quien cobra, y con que se puede pagar. */}
        <div className="mt-5 space-y-2.5 border-t border-border pt-5">
          <p className="nota flex items-start gap-2 text-text">
            <Candado className="mt-[3px]" />
            <span>{t("mp.protegido")}</span>
          </p>
          <p className="nota">{t("mp.yTeLlevamos")}</p>
          <PaymentIcons className="logos-pago pt-1" texto="aceptamos" />
        </div>
      </form>
    </div>
  )
}
