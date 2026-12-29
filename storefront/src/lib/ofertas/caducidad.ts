"use client"

import { useEffect, useState } from "react"
import { FIN_DESCUENTO_MS } from "./config"

/**
 * EL CANDADO QUE NO DEPENDE DE NINGÚN RELOJ DE SERVIDOR.
 *
 * ── POR QUÉ EXISTE ────────────────────────────────────────────────────────
 *
 * `descuentoVisible()` ya comprueba que la fecha de hoy esté dentro de la
 * ventana de la campaña. El problema es CUÁNDO lo comprueba: el HTML de este
 * sitio se hornea en el build y no se regenera solo. Medido en producción el
 * 2026-12-14: tres peticiones seguidas a /es/ofertas devuelven
 * `x-nextjs-cache: HIT`, el mismo etag y el mismo HTML byte a byte, con `age`
 * subiendo. Las páginas declaran `revalidate = 60` y aun así el contenido es
 * el del build.
 *
 * Así que la ventana de `config.ts` solo garantiza que el build SALGA
 * correcto. Entre el cierre de una campaña y el siguiente despliegue, el sitio
 * sigue enseñando lo que horneó. Eso es exactamente lo que pasó al cerrar el
 * Buen Fin: 19 horas anunciando 15 tachados de descuentos que Shopify ya tenía
 * apagados.
 *
 * El reloj del NAVEGADOR no depende de que nadie despliegue. Este hook lo
 * mira y, pasada la fecha de fin, el sitio vuelve a precio de lista aunque
 * `descuentos.json` siga trayendo las ofertas.
 *
 * ── EL PEOR CASO ES PRECIO DE LISTA, NUNCA UN DESCUENTO MUERTO ────────────
 *
 * Esa es la asimetría que manda aquí. Enseñar el precio de lista cuando había
 * una oferta cuesta una venta; anunciar una oferta que la caja ya no cobra
 * quema al cliente en el checkout, que es de donde no se vuelve.
 *
 * ── CÓMO EVITA EL DESAJUSTE DE HIDRATACIÓN ────────────────────────────────
 *
 * Arranca en `false` —lo mismo que renderizó el servidor— y solo decide
 * después de montar. Si la campaña sigue viva, nunca cambia y no se nota. Si
 * ya caducó, hay un parpadeo de una fracción de segundo con el precio
 * rebajado antes de volver al de lista. Un parpadeo contra 19 horas: no hay
 * discusión.
 *
 * Se revisa cada minuto, no solo al montar, para que una pestaña abierta
 * encima de la medianoche del cierre también se corrija sola.
 */
export function useOfertaCaducada(): boolean {
  /* SIEMPRE false DESDE EL 2026-12-29, y el candado no se echa de menos.
   *
   * Esto existía porque el precio se horneaba en el build: si un despliegue
   * no salía a tiempo, el sitio se quedaba anunciando tachados de descuentos
   * ya apagados, y este reloj del NAVEGADOR era lo único que podía taparlo
   * sin desplegar. Costó aprenderlo: diecinueve horas al cerrar el Buen Fin.
   *
   * Ya no hay nada que tapar. El precio lo trae la sonda, que le pregunta a
   * la caja cada diez minutos; cuando Shopify apaga un descuento, desaparece
   * del dato y con él el tachado. Un candado por fecha encima de eso sería
   * peor que inútil: la campaña ya no TIENE fecha de fin en el código, así
   * que el candado solo podría equivocarse.
   *
   * Se deja la función, que la llaman seis componentes, y se borra con el
   * resto del código muerto en la limpieza. */
  return false
}
