import { LocalizedLink as Link } from "@/components/LocalizedLink"
import { ProductCard } from "./ProductCard"
import { ProductRail } from "./ProductRail"
import { T } from "@/components/T"
import { getCombos } from "@/lib/shopify"
import type { Product } from "@/lib/shopify/types"

/**
 * Combos — el par y su cinturón, como TARJETAS en la portada.
 *
 * Lo pidió el dueño el 2026-12-07, el mismo día que subió los quince: tenerlos
 * en su sección no basta si a la portada no llega ninguno. Mismo encabezado
 * que las filas de novedades, de exóticas y de cintos —eyebrow, título,
 * leyenda, "Ver todo" a la derecha y una regla— para que la portada siga
 * leyéndose como una sola pieza.
 *
 * VA ARRIBA DE JOSEPHA, justo después de las dos filas de novedades. Nació
 * entre las exóticas y los cintos —un combo es una bota Y un cinto, así que
 * hacía de puente entre las dos filas— y el dueño la subió el mismo día: es
 * producto nuevo y de los más caros del catálogo (de $4,799 a $6,699), y seis
 * secciones más abajo solo lo veía quien bajara hasta el final.
 *
 * OCHO Y NO QUINCE. Es el mismo número que la fila de exóticas, y por la misma
 * razón: la portada enseña una muestra y "Ver todo" se encarga del resto.
 * Meter los quince alarga el riel hasta el absurdo y carga la página más
 * importante del sitio con tarjetas que nadie va a arrastrar. Salen los más
 * nuevos primero, igual que en /combos y en el catálogo.
 *
 * RIEL Y NO REJILLA, igual que los cintos: enseña cuatro y deja asomar el
 * quinto —la señal de que hay más—, con flechas en escritorio y arrastre en
 * móvil. `singleImage` es obligatorio dentro del riel: dos deslizadores
 * horizontales anidados se pelean el dedo en móvil (ver ProductRail).
 *
 * Server component: un fetch en build. SIN COMBOS NO HAY SECCIÓN —ni hueco ni
 * título huérfano—, que es lo mismo que hacen los cintos y lo que hace que
 * esto se apague solo el día que el dueño los despublique.
 */
const CUANTOS = 8

export async function Combos() {
  const combos = await getCombos().catch(() => [] as Product[])
  if (combos.length === 0) return null

  return (
    <section className="contenedor seccion">
      <div className="mb-8 flex items-end justify-between gap-6 border-b border-border pb-4">
        <div>
          <p className="eyebrow text-text-muted mb-2">
            <T k="combos.eyebrow" />
          </p>
          <h2 className="display-m">
            <T k="combos.titulo" />
          </h2>
          <p className="cuerpo mt-3 max-w-[52ch] text-text-muted">
            <T k="combos.home.desc" />
          </p>
        </div>
        <Link
          href="/combos"
          className="cuerpo -my-3 shrink-0 py-3 text-leather underline-offset-4 transition-colors duration-[180ms] hover:underline"
        >
          <T k="nav.seeAll" />
          <span className="ml-1.5" aria-hidden>→</span>
        </Link>
      </div>

      <ProductRail label="Combos">
        {combos.slice(0, CUANTOS).map((p) => (
          <ProductCard key={p.id} product={p} singleImage />
        ))}
      </ProductRail>
    </section>
  )
}
