"use client"

import { createContext, useContext } from "react"
import { useOfertaCaducada } from "./caducidad"

/**
 * EL MAYOR DESCUENTO VIVO, LEÍDO EN EL SERVIDOR Y REPARTIDO AL CLIENTE.
 *
 * Por qué existe: la barra de navegación y el cintillo necesitan saber si hay
 * ofertas y de cuánto, y los dos son componentes de CLIENTE —no pueden abrir
 * el archivo de precios—. La primera solución fue que el prebuild escribiera
 * el número en un módulo de TypeScript y que lo importaran. Parecía limpio y
 * tenía un fallo que costó encontrar:
 *
 *   EL BUILD DE AMPLIFY CACHEA `.next/cache`. Un archivo de CÓDIGO generado en
 *   cada build puede quedarse compilado del build anterior, y entonces el
 *   servidor y el cliente dicen cosas distintas. Pasó de verdad el 2026-11-10:
 *   en botasleon.com la página de ofertas decía "No deals right now" —leyendo
 *   el archivo de precios, que estaba vacío y era correcto— mientras la barra
 *   seguía enseñando la pestaña de temporada, compilada con el 30 de México.
 *
 * La regla que sale de ahí: un DATO que cambia cada build se reparte como
 * dato, no como código. El layout —que es de servidor— lee el archivo de
 * precios en cada render y lo pasa por aquí. Viaja en el HTML, así que está
 * desde el primer momento y no parpadea, y no hay nada compilado que se pueda
 * quedar viejo.
 */

const Ctx = createContext<number>(0)

export function OfertasProvider({
  maximo,
  children,
}: {
  maximo: number
  children: React.ReactNode
}) {
  return <Ctx.Provider value={maximo}>{children}</Ctx.Provider>
}

/**
 * El mayor descuento vivo, en porcentaje. 0 si no hay ninguno.
 *
 * CON EL CANDADO DEL CIERRE DENTRO, y por eso aquí y no en cada componente.
 * De este número cuelgan la pestaña roja del escritorio, su casilla con el
 * porcentaje, la franja del cajón del teléfono y el cintillo: todos preguntan
 * `hayVitrina(maximo)`. Devolviendo 0 pasada la fecha de fin, las cuatro
 * superficies se apagan de una vez y ninguna puede quedarse anunciando un
 * descuento que la caja ya no cobra.
 *
 * El número lo lee el servidor del archivo de precios, que es del build; el
 * reloj que lo caduca es el del navegador. Ver ./caducidad.ts.
 */
export function useDescuentoMaximo(): number {
  const maximo = useContext(Ctx)
  const caducada = useOfertaCaducada()
  return caducada ? 0 : maximo
}
