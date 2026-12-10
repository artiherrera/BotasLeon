"use client"

import { useEffect, useRef, useState } from "react"
import { LocalizedLink as Link } from "@/components/LocalizedLink"
import { useLocale } from "@/lib/i18n/context"
import {
  RUTA_OFERTAS,
  llaveVitrina,
  hayVitrina,
  enAntesala,
  eventoAnunciado,
  eventoActual,
} from "@/lib/ofertas/config"
import { fondoTemporada } from "@/lib/ofertas/temas"
import { useDescuentoMaximo } from "@/lib/ofertas/contexto"
import { useHayCombos } from "@/lib/catalogo/contexto"

/**
 * MegaMenu — navegación principal con dropdowns full-width.
 *
 * Desktop: hover sobre un item con `sections` abre panel debajo del
 * header. ESC cierra. Mouse leave del panel cierra (con pequeño delay
 * para no cerrarse al cruzar el gap).
 *
 * Hasta 1150px el nav se oculta y manda MobileNav. El número está medido, no
 * elegido: con Instrument Sans Medium a 13px y tracking .08em las OCHO
 * etiquetas en mayúsculas miden 728px en español, que es el caso peor, con el
 * padding px-2 y los chevrones. La cuenta entera —logo, gaps y grupo derecho,
 * y por qué el buscador escrito espera hasta 1340— está en Header.tsx, y hay
 * que rehacerla si se añade otro ítem.
 *
 * El padding se queda en px-2 y no px-3: con px-3 la fila pedía 1225 y a 1280
 * solo hay 1200.
 *
 * Las sub-categorías (Vaqueras, Clásicas, etc.) viven en sub-rutas
 * estáticas /hombre/[estilo], /mujer/[estilo], /nino/[estilo] —
 * URLs limpias indexables (sin ?estilo=). El padre /hombre sigue
 * siendo el listado general.
 */

type Section = {
  title: string
  links: Array<{ label: string; href: string; description?: string }>
}

type MenuItem = {
  label: string
  /** Se pinta en el rojo de la temporada y el nombre lo decide la fecha. */
  temporada?: boolean
  /** Solo se pinta si ESTE mercado vende combos. Ver useHayCombos(). */
  combos?: boolean
  href: string
  sections?: Section[]
  ctaHref?: string
  ctaLabel?: string
}

// Los `label`/`description`/`ctaLabel` son LLAVES del diccionario i18n
// (@/lib/i18n/dictionary), no texto literal — se resuelven con t() al render.
const MENU: MenuItem[] = [
  {
    label: "nav.men",
    href: "/hombre",
    sections: [
      {
        title: "nav.byStyle",
        links: [
          { label: "style.western", href: "/hombre/vaqueras", description: "style.western.desc" },
          { label: "style.booties", href: "/hombre/botines", description: "style.booties.desc" },
          { label: "style.classic", href: "/hombre/clasicas", description: "style.classic.desc" },
          { label: "style.ranch", href: "/hombre/rancho", description: "style.ranch.desc" },
          { label: "style.exotic", href: "/hombre/exoticas", description: "style.exotic.desc" },
        ],
      },
    ],
    ctaHref: "/hombre",
    ctaLabel: "nav.cta.men",
  },
  {
    label: "nav.women",
    href: "/mujer",
    sections: [
      {
        title: "nav.byStyle",
        links: [
          { label: "style.western", href: "/mujer/vaqueras", description: "style.western.desc" },
          { label: "style.booties", href: "/mujer/botines", description: "style.booties.desc" },
          { label: "style.classic", href: "/mujer/clasicas", description: "style.classic.desc" },
          { label: "style.tall", href: "/mujer/largas", description: "style.tall.desc" },
          { label: "style.exotic", href: "/mujer/exoticas", description: "style.exotic.desc" },
          // Josepha no es un estilo, es una casa, y va aquí porque sus tres
          // piezas son de mujer: quien abre este menú es a quien le sirve.
          { label: "nav.josepha", href: "/josepha", description: "nav.josepha.desc" },
        ],
      },
    ],
    ctaHref: "/mujer",
    ctaLabel: "nav.cta.women",
  },
  // Solo se enlazan las sub-categorías CON producto. Sombreros, Carteras y
  // Cuidado del cuero existen como ruta pero están vacías: enlazarlas sería
  // mandar al comprador a una página en blanco.
  {
    label: "nav.accessories",
    href: "/accesorios",
    sections: [
      {
        title: "nav.explore",
        links: [
          { label: "nav.belts", href: "/accesorios/cinturones", description: "nav.belts.desc" },
        ],
      },
    ],
    ctaHref: "/accesorios",
    ctaLabel: "nav.cta.accessories",
  },
  /*
   * AQUÍ ESTABA LA PESTAÑA MARCAS, con su desplegable. El dueño decidió el
   * 2026-12-10 dejar de enseñar las marcas: dieciséis casas para ciento
   * cuarenta y dos productos —siete de ellas con tres productos o menos— son
   * nombres que el comprador de botas no conoce y que le parten el catálogo
   * en trozos que no le dicen nada. Las marcas se quedan en Shopify, para
   * dentro.
   *
   * JOSEPHA SÍ SE QUEDA, y no es una excepción incoherente: su pestaña
   * —la de abajo— no lleva a una página de marca generada, lleva a /josepha,
   * que es una landing hecha a mano. Deja de presentarse como "una de las
   * casas" y pasa a ser una colección con nombre propio.
   */
  // JOSEPHA, PESTAÑA PROPIA. Lo pidió el dueño el 2026-11-09 —"integra
  // Josepha en la navbar, con la landing que hicimos"— y eligió que además
  // de los dos enlaces de arriba tuviera su propio lugar en la barra. Cuesta
  // ancho: ver la cuenta en el comentario de arriba, que se rehízo al
  // añadirla. Va después de Marcas porque es una casa, no una categoría.
  {
    label: "nav.josepha",
    href: "/josepha",
  },
  /**
   * COMBOS, DE VUELTA Y EN SU SITIO DE ANTES.
   *
   * Se quitó el 2026-12-01 porque la página era un armador sin producto
   * propio, y vuelve el 2026-12-07 porque el dueño subió quince combos de
   * verdad a Shopify. Va aquí, donde estaba, para no mover de sitio una
   * pestaña que los clientes ya conocían de septiembre.
   *
   * NO SE PINTA SI EL MERCADO NO LOS VENDE. Hoy los quince están solo en el
   * catálogo mexicano, así que en botasleon.com esta pestaña no existe —y su
   * página contesta 404— en vez de llevar a una rejilla vacía. Lo decide un
   * DATO de Shopify, no `isMX`: ver lib/catalogo/contexto.
   */
  {
    label: "nav.combos",
    href: "/combos",
    combos: true,
  },
  /**
   * LA PESTAÑA DE TEMPORADA, EN ROJO, EN EL SITIO QUE OCUPABA OUTLET.
   *
   * El dueño la pidió para el Buen Fin (2026-11-10): "en la nav bar quita
   * outlet y ponlo como Buen Fin, incluye el color rojo que ya usamos". Y
   * Outlet no se echa de menos: filtra por precio de comparación, que está
   * vacío en los 110 productos, así que llevaba meses enseñando "sin ofertas
   * por ahora". La página sigue existiendo; lo que se fue es el enlace que no
   * llevaba a nada —y por eso, al desmontar la campaña, NO se devolvió—.
   *
   * HOY NO SE PINTA: hayVitrina() es false con el interruptor de ofertas
   * apagado, así que el menú tiene un hueco menos y ninguna promesa muerta.
   * Vuelve sola en cuanto se encienda una campaña, con el nombre que le ponga
   * llaveVitrina() —"Black Friday", "Cyber Monday" u "Ofertas"—, para que no
   * se quede anunciando en enero algo de noviembre.
   */
  {
    label: "nav.outlet",
    href: RUTA_OFERTAS,
    temporada: true,
  },
  {
    label: "nav.visit",
    href: "/visitanos",
  },
]

const CLOSE_DELAY_MS = 200

export function MegaMenu() {
  const { t } = useLocale()
  const maximoOferta = useDescuentoMaximo()
  const conCombos = useHayCombos()
  const [openIdx, setOpenIdx] = useState<number | null>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const cancelClose = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
  }
  const scheduleClose = () => {
    cancelClose()
    closeTimer.current = setTimeout(() => setOpenIdx(null), CLOSE_DELAY_MS)
  }
  const open = (idx: number) => {
    cancelClose()
    setOpenIdx(idx)
  }

  // ESC cierra
  useEffect(() => {
    if (openIdx === null) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenIdx(null)
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [openIdx])

  /**
   * LAS PESTAÑAS QUE DE VERDAD SE PINTAN, calculadas UNA vez.
   *
   * Antes el filtro vivía dentro del .map y `activeItem` leía `MENU[openIdx]`:
   * dos listas distintas con el mismo índice. Mientras las pestañas
   * escondibles fueran las últimas no se notaba —ninguna de las que abren
   * panel va después—, pero era una trampa esperando a que alguien metiera una
   * pestaña con desplegable al final. Con los combos ya son dos las que se
   * esconden, así que se arregla ahora: una lista, un índice.
   */
  const visibles = MENU.filter(
    (item) =>
      (!item.temporada || hayVitrina(maximoOferta)) && (!item.combos || conCombos)
  )

  const activeItem = openIdx !== null ? visibles[openIdx] : null
  const showPanel = activeItem?.sections && activeItem.sections.length > 0

  return (
    <>
      <nav
        className="hidden min-[1150px]:flex items-center"
        onMouseLeave={scheduleClose}
      >
        {visibles.map((item, idx) => (
          <div
            key={item.label}
            onMouseEnter={() => open(idx)}
            className="relative"
          >
            <Link
              href={item.href}
              onClick={() => setOpenIdx(null)}
              /* LA PESTAÑA DE TEMPORADA ES UN BOTÓN, no un rótulo en rojo.
                 Lo corrigió el dueño: "que ese botón solo sea rojo y letras
                 blancas". Con razón — en una fila de ocho rótulos en tinta,
                 uno en rojo se lee como un enlace distinto; un bloque sólido
                 se lee como la puerta a la que hay que entrar.

                 Y se queda sin el subrayado de las demás: un botón relleno no
                 necesita que le subrayen el texto, y encima a media altura del
                 bloque quedaba cortado. En su lugar, al pasar el ratón se
                 oscurece un punto (brightness-95), que es lo único que admite
                 un sistema visual sin sombras ni degradados.

                 El blanco sobre este rojo da 5.89:1. */
              className={`nav-label relative flex items-center gap-1 whitespace-nowrap ${
                item.temporada
                  ? "text-bg px-3 py-1.5 font-bold transition-[filter] duration-[180ms] hover:brightness-95"
                  : `px-2 py-2 text-text after:pointer-events-none after:absolute after:inset-x-2 after:bottom-1 after:h-px after:origin-left after:scale-x-0 after:bg-text after:transition-transform after:duration-[180ms] hover:after:scale-x-100 ${
                      openIdx === idx ? "after:scale-x-100" : ""
                    }`
              }`}
              style={
                // EL COLOR LO PONE LA TEMPORADA. Era ROJO_OFERTA fijo —el rojo
                // del Buen Fin— y con el cintillo de arriba ya en negro de
                // campaña la pestaña roja se leía como de otra tienda. En
                // antesala manda el evento ANUNCIADO: la campaña todavía no
                // empieza, pero la pestaña ya la nombra.
                item.temporada
                  ? {
                      backgroundColor: fondoTemporada(
                        enAntesala() ? eventoAnunciado() : eventoActual()
                      ),
                    }
                  : undefined
              }
              aria-expanded={openIdx === idx && !!item.sections}
              aria-haspopup={item.sections ? "true" : undefined}
            >
              {t(item.temporada ? llaveVitrina() : item.label)}
              {item.sections && (
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className={`opacity-60 transition-transform duration-[180ms] ${openIdx === idx ? "rotate-180" : ""}`}
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              )}
            </Link>
            {openIdx === idx && item.sections && (
              <div
                aria-hidden
                className="absolute left-1/2 -translate-x-1/2 -bottom-1 w-2 h-2 rotate-45 bg-bg border-l border-t border-border"
              />
            )}
          </div>
        ))}
      </nav>

      {/* Panel desplegable — full-width debajo de la cabecera. Fondo sólido y
          una línea de 1px, sin sombra: la sombra era la única del sistema y
          servía para despegar el panel de un fondo que ya es distinto. */}
      {showPanel && activeItem && (
        <div
          className="absolute left-0 right-0 top-full
            bg-bg border-b border-border z-30"
          onMouseEnter={cancelClose}
          onMouseLeave={scheduleClose}
        >
          <div className="contenedor py-8 grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-10">
            {/* Sections — el title del section ("Por estilo") se omite
                porque es redundante con los sub-items que claramente son
                estilos. Si en el futuro hay sections distintas (ej.
                "Por color" / "Por marca" en el mismo dropdown), se puede
                reactivar el título por section. */}
            <div>
              {/* Enlace destacado al listado completo (ver TODO lo de Hombre /
                  Mujer). Redundante con el CTA de la derecha a propósito: es el
                  target obvio para quien solo quiere el listado general. */}
              <Link
                href={activeItem.href}
                onClick={() => setOpenIdx(null)}
                className="nav-label group mb-6 inline-flex items-center gap-1.5 text-leather transition-colors duration-[180ms] hover:text-text"
              >
                {t(activeItem.ctaLabel ?? "nav.seeAll")}
                <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
              </Link>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              {activeItem.sections!.map((section) => (
                <div key={section.title}>
                  <ul className="space-y-3">
                    {section.links.map((link) => (
                      <li key={link.label}>
                        <Link
                          href={link.href}
                          onClick={() => setOpenIdx(null)}
                          className="group block"
                        >
                          <span className="text-base font-medium text-text underline-offset-4 group-hover:underline">
                            {t(link.label)}
                          </span>
                          {link.description && (
                            <span className="block text-xs text-text-muted mt-0.5">
                              {t(link.description)}
                            </span>
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              </div>
            </div>

            {/* CTA visual. Era una tarjeta oscura con dos degradados radiales
                encima: segunda superficie oscura del sitio y el único
                degradado que quedaba. Ahora es plato con tinta, que es la
                misma superficie de la foto de producto. */}
            {activeItem.ctaHref && (
              <Link
                href={activeItem.ctaHref}
                onClick={() => setOpenIdx(null)}
                className="group bg-plate text-text p-8 flex flex-col justify-between min-h-[180px]"
              >
                <p className="eyebrow text-text-muted">
                  {t(activeItem.label)}
                </p>
                <div>
                  <p className="text-base font-medium mb-2 leading-tight">
                    {activeItem.ctaLabel ? t(activeItem.ctaLabel) : t("nav.explore")}
                  </p>
                  <span className="nav-label inline-flex items-center text-leather">
                    {t("nav.seeAll")}
                    <span className="ml-2 transition-transform duration-[180ms] group-hover:translate-x-1">
                      →
                    </span>
                  </span>
                </div>
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  )
}
