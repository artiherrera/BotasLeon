"use client"

import { useEffect, useState } from "react"
import { LocalizedLink as Link } from "@/components/LocalizedLink"
import { useLocale, useT } from "@/lib/i18n/context"
import {
  fetchAllReviews,
  formatReviewDate,
  tiempoResena,
  type JudgemeReview,
} from "@/lib/judgeme/reviews"

/**
 * HomeReviews — prueba social de la portada: tres reseñas reales de la tienda
 * (Judge.me), no de un producto.
 *
 * Solo entran las de CINCO estrellas. Las de cuatro no desaparecen: siguen en
 * la ficha del producto, donde el visitante ve la bota, el precio y el resto de
 * opiniones, y el matiz se entiende. En la portada, fuera de contexto, una de
 * cuatro solo resta.
 *
 * Ya no es carrusel: tres tarjetas fijas. Cuando se hizo había ocho reseñas en
 * toda la tienda (hoy 22) y un riel con flechas prometía un fondo que no
 * existía.
 *
 * CUÁLES TRES: ver la nota de la selección, aquí abajo. No es un detalle —es
 * lo único que decide si esta sección envejece o no—.
 *
 * Client component: fetch + DOMParser en cliente, así el home sigue siendo
 * estático — la sección se rellena tras hidratar y, si no hay reseñas, no se
 * pinta nada.
 */
const MAX_CARDS = 3

/**
 * Nombre legible del modelo a partir del handle de Shopify
 * ("bota-lucy-floter-miel" → "Bota Lucy Floter Miel"). El parser de Judge.me
 * guarda solo el handle del producto; el título real vendría del texto del
 * enlace de la reseña, que hoy se descarta en lib/judgeme/reviews.ts.
 */
function nombreDeModelo(handle: string): string {
  return handle
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ")
}

export function HomeReviews() {
  const t = useT()
  const { locale } = useLocale()
  const dateLocale = locale === "en" ? "en-US" : "es-MX"
  const [reviews, setReviews] = useState<JudgemeReview[] | null>(null)
  const [total, setTotal] = useState(0)
  const [avg, setAvg] = useState(0)

  useEffect(() => {
    let active = true
    fetchAllReviews()
      .then((all) => {
        if (!active) return
        setTotal(all.length)
        if (all.length) {
          setAvg(all.reduce((s, r) => s + r.rating, 0) / all.length)
        }
        /**
         * QUÉ TRES RESEÑAS SE ENSEÑAN. Dos reglas, y las dos nacen de un
         * fallo reportado por el dueño el 2026-12-03: "no se ven las imágenes
         * que se dejan en reseñas" y "no se han actualizado las reseñas".
         *
         * Las dos cosas eran la misma: aquí se ordenaba por TENER TÍTULO y
         * nada más —`Number(!!b.title) - Number(!!a.title)`—, con el argumento
         * de que la tarjeta pone el título en display y sin él se ve coja. El
         * resultado medido ese día: de 22 reseñas, la portada enseñaba
         * siempre las mismas tres de septiembre, y las DOS únicas con foto de
         * la tienda no salían jamás. Una reseña nueva sin título —como la del
         * 3 de diciembre, cinco estrellas y con foto— se iba al final de la
         * cola y no se veía nunca. Lo que el dueño leía como "no se
         * actualiza" era literalmente eso.
         *
         * 1. POR FECHA, la más nueva primero. Explícita, no la del widget:
         *    que el orden de la sección dependa de en qué orden le dé la gana
         *    devolver el HTML a Judge.me es un fallo esperando a pasar.
         * 2. LA MÁS NUEVA CON FOTO ABRE LA FILA. Una foto que tomó un cliente
         *    con su teléfono —la bota puesta, en la calle— prueba más que
         *    cualquier frase, y es lo que esta sección existe para hacer. Si
         *    no hay ninguna con foto, las tres son las más nuevas y ya.
         *
         * El título dejó de mandar a propósito: era la causa. Una tarjeta sin
         * título se lee perfectamente —estrellas, texto, foto y firma—, y
         * preferir el título por encima de todo es lo que dejó la sección
         * congelada tres meses.
         */
        const elegibles = all
          .filter((r) => r.rating === 5 && r.body.trim().length > 3)
          .sort((a, b) => tiempoResena(b.date) - tiempoResena(a.date))
        const conFoto = elegibles.find((r) => r.photos.length > 0)
        const resto = elegibles.filter((r) => r !== conFoto)
        setReviews((conFoto ? [conFoto, ...resto] : resto).slice(0, MAX_CARDS))
      })
      .catch(() => {
        if (active) setReviews([])
      })
    return () => {
      active = false
    }
  }, [])

  if (!reviews || reviews.length === 0) return null

  return (
    <section aria-label={t("reviews.aria")} className="contenedor seccion">
      <div className="mb-8 flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow text-text-muted mb-2">{t("reviews.eyebrow")}</p>
          <h2 className="display-m">{t("reviews.title")}</h2>
        </div>
        {total > 0 && (
          <div className="flex items-center gap-2">
            <Stars n={Math.round(avg)} />
            <span className="nota">
              {avg.toFixed(1)} · {t("reviews.count").replace("{n}", String(total))}
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
        {reviews.map((r) => (
          <article key={r.id} className="flex flex-col bg-plate p-6">
            <Stars n={r.rating} />
            {r.title && <p className="display-s mt-3">{r.title}</p>}
            <p className="cuerpo medida-lectura mt-2 text-text-muted">{r.body}</p>
            {/* LA FOTO, A 96px Y NO A 56. Es la prueba de la sección —la bota
                puesta, en la calle, fotografiada por quien la compró— y a 56
                dentro de una tarjeta de 380 se leía como un icono: no se
                distinguía la bota. Sigue siendo una miniatura y no una
                portada; lo que se arregla es que se vea LO QUE ES. */}
            {r.photos.length > 0 && (
              <div className="mt-4 flex gap-2">
                {r.photos.slice(0, 3).map((src, i) => (
                  // eslint-disable-next-line @next/next/no-img-element -- imagen de Judge.me
                  <img
                    key={i}
                    src={src}
                    alt={t("review.photoAlt")}
                    className="h-24 w-24 object-cover"
                  />
                ))}
              </div>
            )}
            <div className="mt-auto pt-6">
              <p className="cuerpo font-medium">
                {r.author || t("review.anonymous")}
                {r.date && (
                  <span className="nota"> · {formatReviewDate(r.date, dateLocale)}</span>
                )}
              </p>
              {r.handle && (
                <Link
                  href={`/products/${r.handle}`}
                  className="cuerpo -mb-3 inline-block py-3 text-leather underline-offset-4 transition-colors duration-[180ms] hover:underline"
                >
                  {t("review.onModel").replace("{modelo}", nombreDeModelo(r.handle))}
                </Link>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function Stars({ n }: { n: number }) {
  const t = useT()
  return (
    <span
      className="text-leather text-sm leading-none"
      aria-label={t("review.starsAria").replace("{n}", String(n))}
    >
      {"★★★★★".slice(0, n)}
      <span className="text-border">{"★★★★★".slice(n)}</span>
    </span>
  )
}
