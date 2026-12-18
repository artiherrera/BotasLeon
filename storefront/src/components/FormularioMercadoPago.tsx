"use client"

import Image from "next/image"
import { useState } from "react"
import { useCart } from "@/components/CartProvider"
import { PaymentIcons } from "@/components/PaymentIcons"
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

  if (!ready) return <p className="nota">{t("mp.cargando")}</p>
  if (!cart || cart.totalQuantity === 0) return <p className="nota">{t("mp.carritoVacio")}</p>

  const total = cart.cost?.totalAmount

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
        className="campo"
        style={errores[k] ? { borderColor: ROJO } : undefined}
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
    <div className="grid gap-10 lg:grid-cols-5 lg:gap-12">
      {/* ── EL RESUMEN ────────────────────────────────────────────────────
          En el teléfono va ARRIBA: ver qué se compra antes de empezar a
          teclear es lo que hace que la gente teclee. En escritorio va a la
          derecha y se queda pegado al bajar. */}
      <aside className="lg:order-2 lg:col-span-2">
        <div className="border border-border bg-plate p-5 lg:sticky lg:top-28">
          <h2 className="display-s mb-4">
            <T k="mp.resumen" />
          </h2>

          <ul className="m-0 list-none space-y-4 p-0">
            {cart.lines.map((l) => {
              const talla = l.attributes?.find((a) => /talla|size/i.test(a.key))?.value
              return (
                <li key={l.id} className="flex gap-3">
                  {l.merchandise.image?.url && (
                    <div className="plato plato-mini h-16 w-[52px] shrink-0 overflow-hidden">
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
                    <p className="nombre-producto truncate text-text">{l.merchandise.product.title}</p>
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
      <form onSubmit={enviar} noValidate className="lg:order-1 lg:col-span-3">
        <section className="mb-9">
          {bloque("1", t("mp.tusDatos"))}
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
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
            <div className="grid gap-4 sm:grid-cols-2">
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
                className="campo"
                style={errores.estado ? { borderColor: ROJO } : undefined}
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
            className="mb-4 border px-4 py-3 text-sm font-semibold"
            style={{ color: ROJO, borderColor: ROJO }}
          >
            {fallo}
          </p>
        )}

        <button type="submit" disabled={enviando} className="btn w-full">
          {enviando ? t("mp.yendo") : t("mp.irAPagar")}
        </button>
        <p className="nota mt-3 text-center">{t("mp.seguro")}</p>
        {/* Los logos aquí no son adorno: es el instante en que el comprador se
            pregunta si esta tienda cobra de verdad. */}
        <PaymentIcons className="mt-4 justify-center" texto="aceptamos" />
      </form>
    </div>
  )
}
