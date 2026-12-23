"use client"

import { createContext, useContext } from "react"

/**
 * LO QUE ESTE MERCADO VENDE, LEÍDO EN EL SERVIDOR Y REPARTIDO AL CLIENTE.
 *
 * Mismo problema y misma solución que lib/ofertas/contexto: el menú es un
 * componente de CLIENTE y no puede preguntarle a Shopify, pero tiene que saber
 * si enseña la pestaña COMBOS o no. El layout —que es de servidor— lo pregunta
 * una vez y lo reparte por aquí.
 *
 * Y LA MISMA REGLA QUE SE APRENDIÓ A GOLPES allá: un dato que cambia en cada
 * build se reparte como DATO, no como código generado. Amplify cachea
 * `.next/cache`, así que un módulo de TypeScript escrito en el prebuild puede
 * quedarse compilado del build anterior y hacer que servidor y cliente digan
 * cosas distintas. Esto viaja en el HTML: está desde el primer pintado, no
 * parpadea y no hay nada que se pueda quedar viejo.
 *
 * Por omisión `false`: si alguien pinta el menú fuera del layout, se queda sin
 * pestaña en vez de enlazar a una página que puede no existir.
 */

type Catalogo = {
  /** ¿Este mercado vende combos? Decide la pestaña COMBOS del menú. */
  combos: boolean
  /** ¿Y chamarras? Decide el enlace del menú y el bloque de la portada. */
  chamarras: boolean
}

const Ctx = createContext<Catalogo>({ combos: false, chamarras: false })

export function CatalogoProvider({
  hayCombos,
  hayChamarras,
  children,
}: {
  hayCombos: boolean
  hayChamarras: boolean
  children: React.ReactNode
}) {
  return (
    <Ctx.Provider value={{ combos: hayCombos, chamarras: hayChamarras }}>
      {children}
    </Ctx.Provider>
  )
}

/** ¿Este mercado vende combos? Decide la pestaña COMBOS del menú. */
export function useHayCombos(): boolean {
  return useContext(Ctx).combos
}

/** ¿Y chamarras? Decide el enlace "Chamarras" dentro de Hombre. */
export function useHayChamarras(): boolean {
  return useContext(Ctx).chamarras
}
