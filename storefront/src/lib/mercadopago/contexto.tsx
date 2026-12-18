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
