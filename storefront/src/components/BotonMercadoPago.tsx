"use client"

import { useEffect, useState } from "react"
import { LocalizedLink as Link, localizeHref } from "@/components/LocalizedLink"
import { useCart } from "@/components/CartProvider"
import { useLocale } from "@/lib/i18n/context"
import { useMercadoPago } from "@/lib/mercadopago/contexto"
import { LogoMercadoPago } from "@/components/LogoMercadoPago"

/**
 * «Pagar con Mercado Pago».
 *
 * Lleva a /pago/datos, que pide la dirección y de ahí manda al cobro. No abre
 * un modal a propósito: en un teléfono un formulario de nueve campos dentro de
 * un modal es una trampa — el teclado tapa la mitad y el botón de cerrar queda
 * a un dedo del de enviar.
 *
 * ── QUIÉN LO VE ──────────────────────────────────────────────────────────
 *
 * Con credenciales de PRODUCCIÓN, todo el mundo, y se pinta en el primer
 * render. Con las de PRUEBA, solo quien llegue con `?mp=prueba`.
 *
 * Eso último no es un adorno: mientras probamos, las credenciales de prueba
 * viven en la rama que sirve botasleon.mx de verdad. Sin esta condición un
 * cliente real acabaría en un checkout que no cobra, y nos enteraríamos por un
 * mensaje enfadado.
 *
 * ── POR QUÉ LA URL SE MIRA EN UN EFECTO Y NO CON useSearchParams ─────────
 *
 * Porque `useSearchParams()` obliga a envolver en <Suspense> cualquier página
 * que se prerenderice, y aquí eso reventó el build entero: las 103 fichas de
 * producto son estáticas. Medido el 2026-12-18.
 *
 * Leer `window.location` en un efecto no tiene ese problema y no cuesta nada:
 * en producción ni siquiera se ejecuta —el botón ya está decidido—, y en
 * pruebas aparecer un tic más tarde da exactamente igual.
 */
export function BotonMercadoPago({
  className = "",
  alPagar,
  deshabilitado,
}: {
  className?: string
  /**
   * SOLO PARA LA FICHA DE PRODUCTO. Allí la bota todavía no está en el
   * carrito, y este botón era un enlace a secas: el cliente llegaba a pagar
   * y le salía «Tu carrito está vacío» salvo que hubiera tocado «Agregar al
   * carrito» antes. Con esto, la ficha mete la línea y luego navega — ver
   * `pagarConMercadoPago` en CartProvider.
   *
   * En el cajón, en /cart y en la barra flotante NO se pasa: allí el carrito
   * ya existe (esos sitios ni se pintan sin él) y el enlace sigue siendo un
   * enlace, con su pestaña nueva.
   */
  alPagar?: (destino: string) => void
  deshabilitado?: boolean
}) {
  const { activo, entorno } = useMercadoPago()
  const { closeCart } = useCart()
  const { t, locale } = useLocale()
  const enPruebas = entorno !== "produccion"
  const [conLlave, setConLlave] = useState(false)

  useEffect(() => {
    if (!enPruebas) return
    setConLlave(new URLSearchParams(window.location.search).get("mp") === "prueba")
  }, [enPruebas])

  if (!activo) return null
  if (enPruebas && !conLlave) return null

  const ruta = enPruebas ? "/pago/datos?mp=prueba" : "/pago/datos"

  const contenido = (
    <>
      {/* El logotipo oficial, del color del texto del boton. La `.btn` ya
          separa sus hijos con 0.5rem, asi que no lleva margen propio. */}
      <LogoMercadoPago className="h-[15px] w-[23px]" />
      {t("mp.boton")}
      {enPruebas && <span className="text-[11px] font-normal uppercase opacity-80">· prueba</span>}
    </>
  )

  if (alPagar) {
    return (
      <button
        type="button"
        onClick={() => alPagar(localizeHref(ruta, locale))}
        disabled={deshabilitado}
        className={`btn w-full ${className}`}
      >
        {contenido}
      </button>
    )
  }

  return (
    <Link
      href={ruta}
      /* EN PESTAÑA NUEVA Y CERRANDO EL CAJON, por encargo del dueño.
       *
       * Las dos cosas van juntas y por el mismo motivo: si el pago se abre
       * aparte, la pestaña de la tienda se queda como estaba, y dejar el cajon
       * del carrito abierto encima seria dejarle al comprador la sensacion de
       * que no paso nada al volver. Se cierra para que la tienda quede limpia
       * detras.
       *
       * `closeCart()` se llama siempre: si el cajon no esta abierto no hace
       * nada, y asi el boton se comporta igual en los sitios donde vive.
       *
       * `rel="noopener"` no es opcional con target _blank: sin el, la pagina
       * que se abre puede manipular la nuestra por `window.opener`. */
      target="_blank"
      rel="noopener"
      onClick={closeCart}
      className={`btn w-full ${className}`}
    >
      {contenido}
    </Link>
  )
}
