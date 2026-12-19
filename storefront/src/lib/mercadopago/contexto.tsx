"use client"

import { createContext, useContext } from "react"

/**
 * Si Mercado Pago está encendido, repartido desde el servidor.
 *
 * ── POR QUÉ NO SE IMPORTA `MP_ACTIVO` Y YA ───────────────────────────────
 *
 * Porque se rompería en silencio. `MP_ACTIVO` se deduce de MP_ACCESS_TOKEN,
 * MP_WEBHOOK_SECRET y SHOPIFY_ADMIN_ACCESS_TOKEN, que son SECRETAS y no
 * llevan prefijo NEXT_PUBLIC_. Next no las mete en el paquete del navegador
 * —bien, es justo lo que debe hacer—, así que en un componente de cliente
 * valdrían `undefined` y la bandera daría false para siempre: el botón no
 * aparecería nunca y nadie entendería por qué.
 *
 * Es la misma lección que costó encontrar con los descuentos (ver
 * lib/ofertas/contexto.tsx): un dato que vive en el servidor se reparte como
 * DATO, no se importa como código. El layout lo lee y lo pasa por aquí.
 */

type Estado = {
  /** ¿Hay con qué cobrar por Mercado Pago? */
  activo: boolean
  /** ¿Se esconde el botón del checkout de Shopify? Solo con credenciales reales. */
  esconderShopify: boolean
  /** "prueba" | "produccion" */
  entorno: string
}

const Ctx = createContext<Estado>({ activo: false, esconderShopify: false, entorno: "prueba" })

export function MercadoPagoProvider({ estado, children }: { estado: Estado; children: React.ReactNode }) {
  return <Ctx.Provider value={estado}>{children}</Ctx.Provider>
}

export function useMercadoPago(): Estado {
  return useContext(Ctx)
}

/**
 * ¿Mercado Pago cobra de verdad Y el público lo está viendo?
 *
 * `activo` solo dice que hay credenciales. Con las de PRUEBA, el botón de
 * Mercado Pago no se le pinta a nadie salvo a quien llegue con `?mp=prueba`
 * (ver BotonMercadoPago), porque esas credenciales viven en la misma rama que
 * sirve botasleon.mx de verdad y un cliente real acabaría en un checkout que
 * no cobra.
 *
 * Así que todo lo que se reacomode ALREDEDOR de ese botón —la barra del móvil
 * en la ficha, el botón de la barra flotante— tiene que preguntar por esto y
 * no por `activo` a secas. Si no, en pruebas el sitio quitaría sus caminos de
 * pago para dejarle el sitio a un botón que nadie ve: una tienda sin caja.
 *
 * El precio es que durante una prueba con `?mp=prueba` esas dos barras siguen
 * apuntando al checkout de Shopify. Da igual: lo que se prueba es el cobro,
 * y el botón de Mercado Pago sí está donde tiene que estar.
 */
export function useMercadoPagoPublico(): boolean {
  const { activo, entorno } = useMercadoPago()
  return activo && entorno === "produccion"
}
