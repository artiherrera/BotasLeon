"use client"

import { useEffect, useRef, useState } from "react"
import { EVENTO_ABRIR_MENU } from "@/components/BarraInferior"
import { useMarcarCajonAbierto } from "@/lib/cajones"
import { createPortal } from "react-dom"
import { LocalizedLink as Link } from "@/components/LocalizedLink"
import Image from "next/image"
import { SocialIcons } from "./SocialIcons"
import { useLocale } from "@/lib/i18n/context"
import { isMX } from "@/lib/market"
import {
  RUTA_OFERTAS,
  llaveVitrinaMenu,
  llaveNombreEvento,
  hayVitrina,
  enAntesala,
  eventoAnunciado,
  eventoActual,
} from "@/lib/ofertas/config"
import { fondoTemporada, cifraTemporada } from "@/lib/ofertas/temas"
import { useDescuentoMaximo } from "@/lib/ofertas/contexto"
import { useHayCombos, useHayChamarras } from "@/lib/catalogo/contexto"

/**
 * MobileNav — hamburger + drawer lateral para navegación mobile.
 *
 * Se ve hasta 1150px: de ahí para arriba manda MegaMenu. El corte estaba en
 * md (768px), luego en lg (1024px) y luego en 1100px; subió a 1150 cuando
 * Josepha entró en el menú y la fila de escritorio dejó de caber con holgura.
 * Medido con la fuente real, no estimado: la cuenta está en Header.tsx.
 *
 * Estructura: TODO desplegado, sin acordeón. Cada categoría grande
 * (HOMBRE / MUJER / NIÑOS) actúa como header de sección, con sus
 * subcategorías visibles debajo. El usuario ve toda la navegación
 * de un vistazo sin tener que hacer tap para expandir nada.
 *
 * Panel OPACO + scrim oscuro (bg-black/50) detrás: la versión translúcida
 * se confundía con la página, y el blur creaba un containing block que ya
 * obligó una vez a portar este drawer a document.body.
 *
 * No duplicamos accesos que ya viven en el Header (Buscar, Mi
 * cuenta, Carrito están como íconos a la derecha del hamburger).
 */

type SubLink = {
  label: string
  href: string
  description?: string
}

type Category = {
  label: string
  href: string
  sublinks: SubLink[]
  ctaLabel: string
}

// Los `label`/`description`/`ctaLabel` son LLAVES del diccionario i18n
// (@/lib/i18n/dictionary) — se resuelven con t() al render.
/** Se inyecta en Hombre en tiempo de render; ver `categorias`. */
const ENLACE_CHAMARRAS = { label: "style.jackets", href: "/hombre/chamarras", description: "style.jackets.desc" }

const CATEGORIES: Category[] = [
  {
    label: "nav.men",
    href: "/hombre",
    sublinks: [
      { label: "style.western", href: "/hombre/vaqueras", description: "style.western.desc" },
      { label: "style.booties", href: "/hombre/botines", description: "style.booties.desc" },
      { label: "style.classic", href: "/hombre/clasicas", description: "style.classic.desc" },
      { label: "style.ranch", href: "/hombre/rancho", description: "style.ranch.desc" },
      { label: "style.exotic", href: "/hombre/exoticas", description: "style.exotic.desc" },
    ],
    ctaLabel: "nav.cta.men",
  },
  {
    label: "nav.women",
    href: "/mujer",
    sublinks: [
      { label: "style.western", href: "/mujer/vaqueras", description: "style.western.desc" },
      { label: "style.booties", href: "/mujer/botines", description: "style.booties.desc" },
      { label: "style.classic", href: "/mujer/clasicas", description: "style.classic.desc" },
      { label: "style.tall", href: "/mujer/largas", description: "style.tall.desc" },
      { label: "style.exotic", href: "/mujer/exoticas", description: "style.exotic.desc" },
      // La casa con página propia, dentro de Mujer: sus tres piezas lo son.
      { label: "nav.josepha", href: "/josepha", description: "nav.josepha.desc" },
    ],
    ctaLabel: "nav.cta.women",
  },
  // Solo las sub-categorías CON producto — ver la nota en MegaMenu.
  {
    label: "nav.accessories",
    href: "/accesorios",
    sublinks: [
      { label: "nav.belts", href: "/accesorios/cinturones", description: "nav.belts.desc" },
    ],
    ctaLabel: "nav.cta.accessories",
  },
]

const QUICK_LINKS: Array<{
  label: string
  href: string
  /** La pestaña de ofertas: fija, con el nombre y el color de la fecha. */
  ofertas?: boolean
  /** Solo si ESTE mercado vende combos. Ver useHayCombos(). */
  combos?: boolean
}> = [
  // Josepha PRIMERO y suelta, no escondida dentro de Mujer: en el teléfono
  // es la pestaña propia que en escritorio tiene en la barra.
  { label: "nav.josepha", href: "/josepha" },
  // Combos: vuelve el 2026-12-07, en el mismo renglón que ocupaba antes de
  // quitarse. Solo se pinta donde se venden —hoy la .mx— porque en el mercado
  // en dólares /combos contesta 404. Ver MegaMenu, que lo explica entero.
  { label: "nav.combos", href: "/combos", combos: true },
  // OFERTAS, FIJA desde el 2026-12-12 —la pidió el dueño— en el renglón que
  // ocupaba la pestaña de temporada, que a su vez sustituyó a Outlet. El
  // nombre lo decide la fecha ("Black Friday", "Cyber Monday" u "Ofertas") y
  // el bloque rojo solo sale con campaña viva. Todo el razonamiento, incluido
  // que hoy la página está vacía porque Shopify no tiene descuentos
  // automáticos, está en MegaMenu.
  { label: "oferta.nombre.ofertas", href: RUTA_OFERTAS, ofertas: true },
  { label: "nav.visit", href: "/visitanos" },
]

const HELP_LINKS = [
  { label: "help.sizeGuide", href: "/guia-tallas" },
  { label: "help.shipping", href: "/envios" },
  { label: "help.returns", href: "/devoluciones" },
  { label: "help.faq", href: "/faq" },
  { label: "help.contact", href: "/contacto" },
]

const COMPANY_LINKS = [
  { label: "company.about", href: "/nosotros" },
  { label: "company.suppliers", href: "/proveedores" },
]

export function MobileNav() {
  const { t } = useLocale()
  const maximoOferta = useDescuentoMaximo()
  const conCombos = useHayCombos()
  const conChamarras = useHayChamarras()
  /* Mismo criterio que en escritorio: dentro de Hombre y solo si este mercado
     las vende. Ver el comentario largo en MegaMenu. */
  const categorias = conChamarras
    ? CATEGORIES.map((c) =>
        c.href === "/hombre"
          ? { ...c, sublinks: [...c.sublinks, ENLACE_CHAMARRAS] }
          : c
      )
    : CATEGORIES
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const hamburgerRef = useRef<HTMLButtonElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  // El drawer se monta vía portal en document.body. Cualquier ancestro con
  // backdrop-filter, transform, filter, perspective o contain se vuelve
  // containing block de los descendientes `position: fixed`, y entonces el
  // alto del drawer mide la cabecera y no el viewport. La cabecera ya no lleva
  // blur, pero el portal es lo que garantiza que no vuelva a pasar.
  useEffect(() => {
    setMounted(true)
  }, [])

  // La barra de abajo pide abrir este mismo cajón. Se comunica por evento y no
  // por props porque MobileNav se monta dentro de la cabecera y la barra vive
  // fuera; pasar el estado obligaría a subirlo hasta la raíz de cada página.
  useEffect(() => {
    const abrir = () => setOpen(true)
    window.addEventListener(EVENTO_ABRIR_MENU, abrir)
    return () => window.removeEventListener(EVENTO_ABRIR_MENU, abrir)
  }, [])

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  // Aparta la barra de cookies mientras esto está abierto (ver lib/cajones).
  useMarcarCajonAbierto(open)

  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [open])

  const wasOpenRef = useRef(false)
  useEffect(() => {
    if (!mounted) return
    if (open) {
      wasOpenRef.current = true
      closeButtonRef.current?.focus()
      return
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false
      hamburgerRef.current?.focus()
    }
  }, [open, mounted])

  const close = () => setOpen(false)

  /**
   * El evento que viste el botón de Ofertas: lo piden el fondo del bloque y el
   * color de la cifra, y se calcula una sola vez por la misma razón que en
   * MegaMenu —dos llamadas sueltas pueden caer a distinto lado de la
   * medianoche y descuadrar el color del bloque con el de la casilla—.
   */
  const eventoPestana = enAntesala() ? eventoAnunciado() : eventoActual()
  /** ¿Hay campaña viva? Decide el rojo Y dónde va el botón en el cajón. */
  const ofertasDestacadas = hayVitrina(maximoOferta)

  /**
   * ARRASTRAR HACIA LA DERECHA PARA CERRAR.
   *
   * La aspa sigue arriba a la derecha, donde todo el mundo la busca, pero
   * ahora que el cajón lo abre la última pestaña de la barra de abajo, esa
   * aspa queda en la esquina más lejana del pulgar de una mano sola. El gesto
   * cierra desde cualquier punto del cajón. No se quita el aspa: quien no
   * prueba gestos se quedaría encerrado.
   *
   * El eje se decide en el primer centímetro y no se vuelve a discutir: si el
   * dedo salió hacia abajo manda la lista, que también se desplaza, y si salió
   * hacia la derecha manda el cajón. Sin esa decisión, leer el menú arrastraría
   * el cajón de lado. `touch-pan-y` en el elemento le dice al navegador lo
   * mismo: lo vertical es suyo, lo horizontal es nuestro.
   *
   * Setenta píxeles para que cuente: por debajo es un roce al desplazar.
   */
  const asideRef = useRef<HTMLElement>(null)
  const arrastre = useRef<{ x0: number; y0: number; manda: boolean | null } | null>(null)

  const alTocar = (e: React.TouchEvent) => {
    const t = e.touches[0]
    arrastre.current = { x0: t.clientX, y0: t.clientY, manda: null }
  }

  const alMover = (e: React.TouchEvent) => {
    const a = arrastre.current
    const el = asideRef.current
    if (!a || !el) return
    const t = e.touches[0]
    const dx = t.clientX - a.x0
    const dy = t.clientY - a.y0

    if (a.manda === null) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return
      a.manda = dx > 0 && Math.abs(dx) > Math.abs(dy)
      // Mientras el dedo manda, el cajón va pegado a él: sin transición, que
      // si no llega con dos décimas de retraso.
      if (a.manda) el.style.transitionDuration = "0s"
    }
    if (!a.manda) return
    el.style.translate = `${Math.max(0, dx)}px 0`
  }

  const alSoltar = (e: React.TouchEvent) => {
    const a = arrastre.current
    const el = asideRef.current
    arrastre.current = null
    if (!el) return
    el.style.transitionDuration = ""
    el.style.translate = ""
    if (!a?.manda) return
    const dx = (e.changedTouches[0]?.clientX ?? a.x0) - a.x0
    if (dx > 70) close()
  }

  const drawer = (
    <>
      <div
        onClick={close}
        aria-hidden={!open}
        className={`min-[1150px]:hidden fixed inset-0 bg-black/50 z-50 transition-opacity duration-[180ms] ${
          open ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      />

      <aside
        ref={asideRef}
        role="dialog"
        aria-modal="true"
        aria-label={t("a11y.nav")}
        inert={!open}
        onTouchStart={alTocar}
        onTouchMove={alMover}
        onTouchEnd={alSoltar}
        onTouchCancel={alSoltar}
        /* POR LA DERECHA, no por la izquierda: el botón que lo abre es la
           última pestaña de la barra de abajo, la de la derecha. Un cajón que
           sale del lado opuesto al dedo que lo llamó se siente como si hubiera
           abierto otra cosa —y de paso la mano tapa lo que acaba de aparecer.
           Mientras el botón vivía arriba a la izquierda (la hamburguesa), lo
           correcto era lo contrario. */
        className={`min-[1150px]:hidden fixed inset-y-0 right-0 w-[90%] max-w-sm bg-bg
          border-l border-border touch-pan-y
          z-50 flex flex-col transition-transform duration-[180ms] ${
            open ? "translate-x-0" : "translate-x-full"
          }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <Link
            href="/"
            onClick={close}
            aria-label={t("a11y.home")}
            className="block transition-opacity hover:opacity-80"
          >
            <Image
              src="/logo_botasleon.png"
              alt="BotasLeón"
              width={800}
              height={220}
              className="h-9 w-auto"
            />
          </Link>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={close}
            aria-label={t("a11y.closeMenu")}
            className="p-3 -mr-3 hover:bg-plate transition-colors duration-[180ms]"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Value prop band */}
        <div className="bg-plate text-text px-5 py-3 nav-label leading-relaxed">
          <p>{t(isMX ? "promo.shippingMx" : "promo.shipping")}</p>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto">
          {/* LAS OFERTAS, LO PRIMERO DEL CAJÓN — y no abajo con los enlaces
              sueltos. Lo cambió el dueño el 2026-12-13 ("quiero que las
              ofertas sean más visibles").

              NO ES GUSTO, ES LO QUE SE VIO EN LA CAPTURA: a 390px el cajón
              abre por Hombre con sus cinco estilos, sigue por Mujer con seis
              y Accesorios, y el botón de Ofertas caía tan abajo que había que
              arrastrar tres pantallas para encontrarlo. La puerta de la
              rebaja pedía más trabajo que cualquier categoría.

              Va a TODO EL ANCHO y no con su ancho propio como el de abajo: en
              el primer renglón del cajón no compite con nada, así que lo que
              manda es que se vea, y una franja roja de borde a borde es lo
              primero que encuentra el ojo al abrir.

              SOLO EN CAMPAÑA. Fuera de ella no sube nada aquí y Ofertas se
              queda abajo, con Josepha y Combos, que es su sitio cuando no hay
              nada detrás: una franja roja permanente a una página que dice
              "sin ofertas por ahora" deja de significar nada en una semana. */}
          {ofertasDestacadas && (
            <Link
              href={RUTA_OFERTAS}
              onClick={close}
              className="flex items-center justify-between gap-3 px-5 py-4 text-base font-bold uppercase tracking-[0.08em] text-bg"
              style={{ backgroundColor: fondoTemporada(eventoPestana) }}
            >
              <span className="flex items-center gap-2">
                {t(llaveNombreEvento(eventoPestana))}
                {maximoOferta > 0 && (
                  <span
                    className="rounded-[3px] bg-white px-1.5 py-0.5 text-[12px] font-bold leading-none tabular-nums"
                    style={{ color: cifraTemporada(eventoPestana) }}
                  >
                    {`\u2212${maximoOferta}%`}
                  </span>
                )}
              </span>
              <span aria-hidden>→</span>
            </Link>
          )}

          {/* Categorías — TODO desplegado */}
          <div className="px-5 pt-6 pb-2 space-y-7">
            {categorias.map((cat) => (
              <section key={cat.label}>
                {/* Header de categoría grande. font-body NO es decorativo: la
                    regla base de globals.css pone la serif en todo h1–h4, así
                    que sin esta clase el nombre de la categoría sale en
                    Instrument Serif — serif en el menú, justo lo que el
                    sistema prohíbe. */}
                <Link
                  href={cat.href}
                  onClick={close}
                  className="block mb-3 group"
                >
                  <h3 className="font-body text-[18px] font-medium uppercase tracking-[0.08em] text-text leading-none underline-offset-4 group-hover:underline">
                    {t(cat.label)}
                  </h3>
                </Link>

                {/* Sublinks visibles siempre */}
                <ul className="space-y-2.5 border-l border-border pl-4">
                  {cat.sublinks.map((sub) => (
                    <li key={sub.label}>
                      <Link
                        href={sub.href}
                        onClick={close}
                        className="block group"
                      >
                        <span className="block text-sm font-medium text-text underline-offset-4 group-hover:underline">
                          {t(sub.label)}
                        </span>
                        {sub.description && (
                          <span className="block text-xs text-text-muted mt-0.5 leading-snug">
                            {t(sub.description)}
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>

                {/* CTA "Ver todas" */}
                <Link
                  href={cat.href}
                  onClick={close}
                  className="nav-label mt-3 ml-4 inline-flex items-center gap-1.5 text-leather transition-colors duration-[180ms] hover:text-text"
                >
                  <span>{t(cat.ctaLabel)}</span>
                  <span>→</span>
                </Link>
              </section>
            ))}
          </div>

          {/* Enlaces sueltos: Josepha, Combos, Ofertas, Visítanos */}
          <div className="px-5 pt-6 pb-2 border-t border-border mt-2">
            {QUICK_LINKS.filter(
              (link) =>
                (!link.combos || conCombos) &&
                // En campaña, Ofertas ya está arriba del todo: aquí sería el
                // mismo botón dos veces en el mismo cajón.
                !(link.ofertas && ofertasDestacadas)
            ).map((link) => (
              /* AQUÍ YA NO HAY BLOQUE ROJO, y no es un olvido: en campaña este
                 enlace no existe —se filtra arriba y el botón sale a todo el
                 ancho en el primer renglón del cajón—. Lo que queda aquí es
                 Ofertas FUERA de campaña, que es un renglón más, como Josepha
                 o Combos. */
              <Link
                key={link.href}
                href={link.href}
                onClick={close}
                className="block border-b border-border py-3.5 text-base font-medium uppercase tracking-[0.08em] text-text underline-offset-4 hover:underline"
              >
                {t(link.ofertas ? llaveVitrinaMenu() : link.label)}
              </Link>
            ))}
            {/* Catálogo — visor HTML (abre en todos los navegadores, no descarga) */}
            <a
              href={isMX ? "/catalogo-es.html" : "/catalogo-en.html"}
              target="_blank"
              rel="noopener noreferrer"
              onClick={close}
              className="block py-3.5 text-base font-medium uppercase tracking-[0.08em] text-text border-b border-border underline-offset-4 hover:underline"
            >
              {t("catalog.nav")}
            </a>
          </div>

          {/* Ayuda */}
          <div className="px-5 pt-6 pb-2">
            <p className="eyebrow text-text-muted mb-3">{t("nav.help")}</p>
            <ul className="space-y-0">
              {HELP_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={close}
                    className="cuerpo block py-2.5 border-b border-border text-text-muted underline-offset-4 hover:text-text hover:underline"
                  >
                    {t(link.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Empresa */}
          <div className="px-5 pt-6 pb-8">
            <p className="eyebrow text-text-muted mb-3">{t("nav.company")}</p>
            <ul className="space-y-0">
              {COMPANY_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={close}
                    className="cuerpo block py-2.5 border-b border-border text-text-muted underline-offset-4 hover:text-text hover:underline"
                  >
                    {t(link.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Footer: contacto + redes sociales + branding */}
        <div className="border-t border-border bg-plate px-5 py-5 space-y-3">
          <a
            href="mailto:contacto@botasleon.com"
            className="cuerpo flex items-center gap-3 text-text underline-offset-4 hover:underline"
          >
            <MailIcon />
            <span>contacto@botasleon.com</span>
          </a>

          {/* Redes sociales */}
          <div className="text-text-muted">
            <SocialIcons size="md" />
          </div>

          <p className="nota pt-1">
            {t("brand.taglineShort")}
          </p>
        </div>
      </aside>
    </>
  )

  return (
    <>
      {/* LA HAMBURGUESA YA NO SE PINTA. El cajón se abre desde la pestaña
          "Menú" de la barra de abajo, que en un teléfono queda a mano del
          pulgar; esta esquina superior izquierda era el peor sitio posible.
          El botón sigue en el árbol —oculto— porque al cerrar el cajón el
          foco vuelve a él, que es lo que espera un lector de pantalla. */}
      <button
        ref={hamburgerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("a11y.openMenu")}
        aria-expanded={open}
        className="hidden"
      >
        <HamburgerIcon />
      </button>
      {mounted ? createPortal(drawer, document.body) : null}
    </>
  )
}

function HamburgerIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="4" y1="6" x2="20" y2="6" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="18" x2="20" y2="18" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  )
}

function MailIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  )
}
