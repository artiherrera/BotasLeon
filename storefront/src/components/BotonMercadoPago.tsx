"use client"

import { useEffect, useState } from "react"
import { LocalizedLink as Link } from "@/components/LocalizedLink"
import { useLocale } from "@/lib/i18n/context"
import { useMercadoPago } from "@/lib/mercadopago/contexto"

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
export function BotonMercadoPago({ className = "" }: { className?: string }) {
  const { activo, entorno } = useMercadoPago()
  const { t } = useLocale()
  const enPruebas = entorno !== "produccion"
  const [conLlave, setConLlave] = useState(false)

  useEffect(() => {
    if (!enPruebas) return
    setConLlave(new URLSearchParams(window.location.search).get("mp") === "prueba")
  }, [enPruebas])

  if (!activo) return null
  if (enPruebas && !conLlave) return null

  return (
    <Link href={enPruebas ? "/pago/datos?mp=prueba" : "/pago/datos"} className={`btn w-full ${className}`}>
      {t("mp.boton")}
      {enPruebas && <span className="ml-2 text-[11px] font-normal uppercase opacity-80">· prueba</span>}
    </Link>
  )
}
