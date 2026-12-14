"use client"

import type { ReactNode } from "react"
import { useOfertaCaducada } from "@/lib/ofertas/caducidad"

/**
 * Envuelve lo que ANUNCIA una rebaja y lo apaga cuando la rebaja se acaba,
 * sin esperar a que nadie despliegue.
 *
 * PARA QUÉ, SI YA HAY UN CANDADO EN LOS PRECIOS. El candado de `PriceMSI` y
 * `ProductCard` devuelve las botas a precio de lista, que es lo que de verdad
 * puede quemar a un cliente en la caja. Pero quedan las superficies que no
 * pintan un precio y sin embargo prometen uno: la banda de la portada
 * ("Hasta 20% menos") y el titular de /ofertas. Esas son de SERVIDOR, o sea
 * horneadas, así que no pueden mirar el reloj por su cuenta. Este envoltorio
 * se lo presta.
 *
 * `enCambio` existe porque a veces no basta con desaparecer: el titular de
 * /ofertas no puede quedarse vacío, tiene que volver a decir "Ofertas" a
 * secas. Los dos árboles los arma el servidor y viajan en el HTML; lo único
 * que decide el cliente es cuál se ve.
 *
 * Ver lib/ofertas/caducidad.ts, que lleva la medición de por qué el HTML no
 * se refresca solo.
 */
export function SiLaOfertaVive({
  children,
  enCambio = null,
}: {
  children: ReactNode
  enCambio?: ReactNode
}) {
  return useOfertaCaducada() ? <>{enCambio}</> : <>{children}</>
}
