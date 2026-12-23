"use client"

import { useEffect, useRef, useState } from "react"
import { LocalizedLink as Link } from "@/components/LocalizedLink"
import { useLocale } from "@/lib/i18n/context"
import {
  RUTA_OFERTAS,
  llaveVitrinaMenu,
  hayVitrina,
  enAntesala,
  eventoAnunciado,
  eventoActual,
} from "@/lib/ofertas/config"
import { fondoTemporada, cifraTemporada } from "@/lib/ofertas/temas"
import { useDescuentoMaximo } from "@/lib/ofertas/contexto"
import { useHayCombos, useHayChamarras } from "@/lib/catalogo/contexto"

/**
 * MegaMenu — navegación principal con dropdowns full-width.
 *
 * Desktop: hover sobre un item con `sections` abre panel debajo del
 * header. ESC cierra. Mouse leave del panel cierra (con pequeño delay
 * para no cerrarse al cruzar el gap).
 *
 * Hasta 1150px el nav se oculta y manda MobileNav. El número está medido, no
 * elegido: con Instrument Sans Medium a 13px y tracking .08em las OCHO
 * etiquetas en mayúsculas miden 728px en español, que era el caso peor, con el
 * padding px-2 y los chevrones. La cuenta entera —logo, gaps y grupo derecho,
 * y por qué el buscador escrito espera hasta 1340— está en Header.tsx, y hay
 * que rehacerla si se añade otro ítem.
 *
 * HOY SON SIETE Y SIEMPRE LAS MISMAS SIETE: Hombre, Mujer, Accesorios,
 * Josepha, Combos, Ofertas y Visítanos. Las ocho de la cuenta de arriba
 * incluían Marcas, que se fue el 2026-12-10, y la de temporada, que se
 * escondía sola; Ofertas ocupa ese hueco desde el 2026-12-12 y en campaña
 * crece a "Cyber Monday" —la etiqueta más larga que se midió—, así que la
 * holgura de esa cuenta sigue cubriendo el caso peor.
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
  /**
   * LA PESTAÑA DE OFERTAS. Está siempre; el nombre y el color los pone la
   * fecha. Ver su entrada en MENU, que lo explica entero.
   */
  ofertas?: boolean
  /** Solo se pinta si ESTE mercado vende combos. Ver useHayCombos(). */
  combos?: boolean
  href: string
  sections?: Section[]
  ctaHref?: string
  ctaLabel?: string
}

// Los `label`/`description`/`ctaLabel` son LLAVES del diccionario i18n
// (@/lib/i18n/dictionary), no texto literal — se resuelven con t() al render.
/** Se inyecta en Hombre en tiempo de render; ver `conMenu` más abajo. */
const ENLACE_CHAMARRAS = { label: "style.jackets", href: "/hombre/chamarras", description: "style.jackets.desc" }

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
   * OFERTAS, PESTAÑA FIJA. La pidió el dueño el 2026-12-12: "pon una pestaña
   * en la web que diga ofertas".
   *
   * NACIÓ ESCONDIÉNDOSE. Era la pestaña de temporada —la estrenó el Buen Fin
   * el 2026-11-10, en el sitio que ocupaba Outlet— y solo se pintaba con una
   * campaña viva (`hayVitrina()`). Fuera de campaña el menú tenía un hueco
   * menos y ninguna promesa muerta, que era el criterio. Ahora el criterio es
   * el del dueño: la puerta de las ofertas está siempre, como en cualquier
   * tienda, y el cliente que la busca sabe dónde mirar sin que se la tengan
   * que anunciar.
   *
   * LO QUE SIGUE SIGUIENDO A LA FECHA SON EL NOMBRE Y EL COLOR:
   *
   *   · El nombre lo da `llaveVitrinaMenu()`: "Black Friday", "Cyber Monday"
   *     u "Ofertas". Así no se queda anunciando en enero algo de noviembre.
   *     Es la versión CORTA a propósito: una campaña puede llamarse "Ofertas
   *     de la semana" sin que eso quepa en una pestaña de 82px — ver la nota
   *     de NOMBRE_LARGO en ofertas/config.ts.
   *   · El BLOQUE ROJO solo sale con campaña viva. Fuera de campaña es una
   *     pestaña normal, con el mismo subrayado que las demás: un botón rojo
   *     permanente deja de significar "aquí pasa algo" a la semana, y el rojo
   *     es de la temporada, no del sitio (ver ROJO_OFERTA).
   *
   * LO QUE EL CÓDIGO NO PUEDE ARREGLAR: la página contesta "Sin ofertas por
   * ahora" mientras Shopify no tenga un descuento automático vivo. Medido
   * contra la tienda el 2026-12-12, no había NINGUNO —los nueve de noviembre
   * caducaron el día 1 y el del cinto el 20 de octubre—, así que la pestaña
   * está y no enseña nada. Lo que la llena es encender un descuento en
   * Shopify Y DESPLEGAR, en ese orden y las dos cosas.
   */
  {
    label: "oferta.nombre.ofertas",
    href: RUTA_OFERTAS,
    ofertas: true,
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
  const conChamarras = useHayChamarras()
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

  /** ¿Hay campaña viva? Es lo único que decide el ROJO de Ofertas, ya no si
   *  la pestaña existe. */
  const enTemporada = hayVitrina(maximoOferta)

  /**
   * LAS PESTAÑAS QUE DE VERDAD SE PINTAN, calculadas UNA vez.
   *
   * Antes el filtro vivía dentro del .map y `activeItem` leía `MENU[openIdx]`:
   * dos listas distintas con el mismo índice. Mientras las pestañas
   * escondibles fueran las últimas no se notaba —ninguna de las que abren
   * panel va después—, pero era una trampa esperando a que alguien metiera una
   * pestaña con desplegable al final. Se arregló con los combos y se queda
   * así: una lista, un índice.
   *
   * Hoy solo se esconden los COMBOS. Ofertas se quedaba fuera cuando no había
   * campaña y desde el 2026-12-12 está siempre.
   */
  const visibles = MENU.filter((item) => !item.combos || conCombos)

  /* CHAMARRAS, DENTRO DE HOMBRE Y SOLO SI LAS HAY.
   *
   * No es una pestaña propia —encargo del dueño: "no van en Mujer, en
   * Accesorios ni como sección aparte"—, así que se inyecta como un enlace
   * más de la columna de estilos de Hombre. Se hace aquí y no en la constante
   * MENU porque la respuesta depende del MERCADO, y MENU es una constante de
   * módulo: en botasleon.com, si no hay chamarras publicadas, el enlace no
   * existe. */
  const conMenu = conChamarras
    ? visibles.map((item) =>
        item.href === "/hombre"
          ? {
              ...item,
              sections: item.sections?.map((sec, i) =>
                i === 0 ? { ...sec, links: [...sec.links, ENLACE_CHAMARRAS] } : sec
              ),
            }
          : item
      )
    : visibles

  /**
   * EL EVENTO QUE VISTE LA PESTAÑA. Se calcula UNA vez y no tres veces dentro
   * del .map: antes el fondo lo pedía en cada vuelta, y ahora la casilla del
   * porcentaje necesita el mismo evento para su color. Dos llamadas sueltas a
   * `eventoActual()` en el mismo render pueden caer a distinto lado de la
   * medianoche y dejar el bloque de un color y la cifra de otro.
   */
  const eventoPestana = enAntesala() ? eventoAnunciado() : eventoActual()

  const activeItem = openIdx !== null ? conMenu[openIdx] : null
  const showPanel = activeItem?.sections && activeItem.sections.length > 0

  return (
    <>
      <nav
        className="hidden min-[1150px]:flex items-center"
        onMouseLeave={scheduleClose}
      >
        {conMenu.map((item, idx) => {
          // El bloque rojo es de la CAMPAÑA, no de la pestaña: sin campaña
          // viva, Ofertas se pinta como cualquier otra.
          const destacada = !!item.ofertas && enTemporada
          return (
          <div
            key={item.label}
            onMouseEnter={() => open(idx)}
            className="relative"
          >
            <Link
              href={item.href}
              onClick={() => setOpenIdx(null)}
              /* EN CAMPAÑA, OFERTAS ES UN BOTÓN, no un rótulo en rojo.
                 Lo corrigió el dueño: "que ese botón solo sea rojo y letras
                 blancas". Con razón — en una fila de siete rótulos en tinta,
                 uno en rojo se lee como un enlace distinto; un bloque sólido
                 se lee como la puerta a la que hay que entrar.

                 Y se queda sin el subrayado de las demás: un botón relleno no
                 necesita que le subrayen el texto, y encima a media altura del
                 bloque quedaba cortado. En su lugar, al pasar el ratón se
                 oscurece un punto (brightness-95), que es lo único que admite
                 un sistema visual sin sombras ni degradados.

                 El blanco sobre este rojo da 5.89:1. */
              className={`nav-label relative flex items-center gap-1 whitespace-nowrap ${
                destacada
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
                destacada ? { backgroundColor: fondoTemporada(eventoPestana) } : undefined
              }
              aria-expanded={openIdx === idx && !!item.sections}
              aria-haspopup={item.sections ? "true" : undefined}
            >
              {t(item.ofertas ? llaveVitrinaMenu() : item.label)}
              {/* EL PORCENTAJE, DENTRO DEL BOTÓN. Lo pidió el dueño el
                  2026-12-13: "quiero que las ofertas sean más conMenu, el
                  botón más vistoso".

                  Es una CASILLA BLANCA CON LA CIFRA EN EL ROJO DE LA CAMPAÑA,
                  que no es un invento de esta pestaña: es el mismo recurso del
                  cronómetro del cintillo —lo más claro sobre lo más oscuro que
                  hay a la vista—. En un sistema sin sombras ni degradados, dos
                  colores planos enfrentados es lo más llamativo que se puede
                  hacer, y de paso dice algo en vez de decorar.

                  EL NÚMERO SALE DE LA SIMULACIÓN, igual que el de la banda y
                  el del cintillo: es el mayor descuento que Shopify cobró de
                  verdad al meter cada bota a un carrito. Por eso la casilla se
                  esconde con `maximoOferta > 0` y no con `destacada` a secas:
                  en ANTESALA la pestaña ya está en rojo pero todavía no hay
                  nada medido, y una casilla con un número inventado sería la
                  única cifra del sitio que la caja no respalda.

                  El menos es U+2212, no un guion: a 11px y en negrita un
                  guion corto se lee como suciedad pegada al número. */}
              {destacada && maximoOferta > 0 && (
                <span
                  className="ml-0.5 rounded-[3px] bg-white px-1.5 py-0.5 text-[11px] font-bold leading-none tabular-nums"
                  style={{ color: cifraTemporada(eventoPestana) }}
                >
                  {`\u2212${maximoOferta}%`}
                </span>
              )}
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
          )
        })}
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
