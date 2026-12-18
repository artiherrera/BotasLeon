"use client"

import { useState } from "react"
import { useCart } from "@/components/CartProvider"
import { useLocale } from "@/lib/i18n/context"
import { NOMBRES_ESTADOS } from "@/lib/mercadopago/estados-mx"
import { formatMoney } from "@/lib/utils"

/**
 * Los datos de envío, antes de mandar al comprador a Mercado Pago.
 *
 * ── POR QUÉ HAY UN FORMULARIO AQUÍ Y NO EN LA CAJA ────────────────────────
 *
 * Checkout Pro cobra, pero no recoge la dirección de envío. Si no se pide
 * aquí, el pedido llega a Shopify sin a dónde mandarlo y hay que perseguir al
 * cliente por WhatsApp — que es justo lo que este sitio lleva meses quitando
 * de en medio.
 *
 * ── CORTO A PROPÓSITO ─────────────────────────────────────────────────────
 *
 * Nueve campos y ni uno más. Cada campo de un formulario de compra cuesta
 * ventas, así que no hay "empresa", ni "referencias", ni "¿cómo nos
 * conociste?". Lo que no es imprescindible para que el paquete llegue, no
 * está.
 *
 * ── AQUÍ NO VIAJA NINGÚN PRECIO ───────────────────────────────────────────
 *
 * Al servidor se le manda el id del carrito y estos nueve campos. Los
 * importes los relee él desde Shopify. Si los mandara el navegador,
 * cualquiera compraría una bota de $7,199 por un peso cambiando un número en
 * la consola.
 *
 * ── LA VALIDACIÓN ESTÁ EN LOS DOS LADOS, Y NO ES REDUNDANCIA ──────────────
 *
 * La de aquí es por cortesía: avisa en el momento, sin recargar. La del
 * servidor es la que manda, porque esta se puede saltar. Las dos comprueban
 * lo mismo para que nadie llegue al servidor a que le digan que no después de
 * haber llenado todo.
 */

type Campos = {
  nombre: string
  apellido: string
  correo: string
  telefono: string
  calle: string
  colonia: string
  cp: string
  ciudad: string
  estado: string
}

const VACIO: Campos = {
  nombre: "", apellido: "", correo: "", telefono: "",
  calle: "", colonia: "", cp: "", ciudad: "", estado: "",
}

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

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
    // CINCO DÍGITOS. Todos los códigos postales de México los tienen.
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
      // Al primer campo con problema, para no dejar al cliente buscándolo.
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
      // A Mercado Pago. No se quita `enviando`: la página se va a ir, y
      // reactivar el botón un instante antes invita a un segundo clic.
      window.location.assign(datos.checkout_url)
    } catch {
      setFallo(t("mp.falloGenerico"))
      setEnviando(false)
    }
  }

  if (!ready) return <p className="nota">{t("mp.cargando")}</p>
  if (!cart || cart.totalQuantity === 0) return <p className="nota">{t("mp.carritoVacio")}</p>

  const total = cart.cost?.totalAmount
  const campo = (
    k: keyof Campos,
    etiqueta: string,
    extra: React.InputHTMLAttributes<HTMLInputElement> = {}
  ) => (
    <label className="block">
      <span className="nota mb-1 block font-semibold text-text">{etiqueta}</span>
      <input
        name={k}
        value={campos[k]}
        onChange={poner(k)}
        aria-invalid={errores[k] ? true : undefined}
        aria-describedby={errores[k] ? `err-${k}` : undefined}
        className={`w-full border px-3 py-2.5 text-base ${errores[k] ? "border-[#C8102E]" : "border-border"}`}
        {...extra}
      />
      {errores[k] && (
        <span id={`err-${k}`} role="alert" className="nota mt-1 block font-semibold" style={{ color: "#C8102E" }}>
          {errores[k]}
        </span>
      )}
    </label>
  )

  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      {total && (
        <p className="precio text-lg">
          {t("mp.totalAPagar")} {formatMoney(total.amount, total.currencyCode)}
        </p>
      )}
      <p className="nota">{t("mp.envioGratis")}</p>

      <div className="grid gap-4 sm:grid-cols-2">
        {campo("nombre", t("mp.nombre"), { autoComplete: "given-name" })}
        {campo("apellido", t("mp.apellido"), { autoComplete: "family-name" })}
      </div>
      {campo("correo", t("mp.correo"), { type: "email", inputMode: "email", autoComplete: "email" })}
      {campo("telefono", t("mp.telefono"), { type: "tel", inputMode: "tel", autoComplete: "tel", maxLength: 20 })}
      {campo("calle", t("mp.calle"), { autoComplete: "address-line1" })}
      {campo("colonia", t("mp.colonia"), { autoComplete: "address-line2" })}
      <div className="grid gap-4 sm:grid-cols-2">
        {campo("cp", t("mp.cp"), { inputMode: "numeric", maxLength: 5, autoComplete: "postal-code" })}
        {campo("ciudad", t("mp.ciudad"), { autoComplete: "address-level2" })}
      </div>

      <label className="block">
        <span className="nota mb-1 block font-semibold text-text">{t("mp.estado")}</span>
        <select
          name="estado"
          value={campos.estado}
          onChange={poner("estado")}
          aria-invalid={errores.estado ? true : undefined}
          className={`w-full border bg-bg px-3 py-2.5 text-base ${errores.estado ? "border-[#C8102E]" : "border-border"}`}
        >
          <option value="">{t("mp.eligeEstado")}</option>
          {NOMBRES_ESTADOS.map((e) => (
            <option key={e} value={e}>{e}</option>
          ))}
        </select>
        {errores.estado && (
          <span role="alert" className="nota mt-1 block font-semibold" style={{ color: "#C8102E" }}>
            {errores.estado}
          </span>
        )}
      </label>

      {fallo && (
        <p role="alert" className="border border-[#C8102E] px-3 py-2.5 text-sm font-semibold" style={{ color: "#C8102E" }}>
          {fallo}
        </p>
      )}

      <button type="submit" disabled={enviando} className="btn w-full">
        {enviando ? t("mp.yendo") : t("mp.irAPagar")}
      </button>
      <p className="nota text-center">{t("mp.seguro")}</p>
    </form>
  )
}
