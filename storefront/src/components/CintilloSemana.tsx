"use client"

import { useLocale } from "@/lib/i18n/context"
import { LocalizedLink as Link } from "@/components/LocalizedLink"
import { RUTA_OFERTAS, esPrimerDia, llaveNombreEvento } from "@/lib/ofertas/config"
import { cierreCampana, frase } from "@/lib/ofertas/fechas"
import { useDescuentoMaximo } from "@/lib/ofertas/contexto"

/**
 * EL CINTILLO DE LAS OFERTAS DE LA SEMANA: un renglón, sin reloj.
 *
 * NO ES CintilloTemporada CON UNA BANDERA. Aquel es la franja de Black Friday:
 * lockup partido en dos renglones, lema, y un cronómetro de cuatro casillas a
 * 24px que es lo más grande de la barra. Esta campaña se pidió **sin cuenta
 * regresiva**, y quitarle el reloj a esa franja la deja siendo un lockup
 * enorme con un hueco en medio. Son dos piezas distintas porque dicen cosas
 * distintas: una mete prisa por horas, esta avisa de una rebaja que dura ocho
 * días.
 *
 * TELÉFONO PRIMERO, que es la condición que puso el dueño. En 390px esto cae
 * en dos renglones y mide 44px; la franja de Black Friday medía 144px en el
 * mismo ancho —un tercio de la pantalla antes de ver una bota— y eso ya costó
 * rehacer la cabecera una vez (ver la nota del gap en CintilloTemporada).
 * Aquí el nombre y los dos datos van en el mismo flujo, separados por puntos
 * medios, y envuelven solos.
 *
 * LO QUE DICE SALE DE DOS SITIOS Y NINGUNO ES UNA CADENA ESCRITA A MANO:
 *
 *   · el porcentaje, de la simulación de carritos (`useDescuentoMaximo`), o
 *     sea de lo que la caja cobró de verdad;
 *   · la fecha, de `SEMANA_FIN` (ver lib/ofertas/fechas.ts).
 *
 * Si mañana el máximo baja de 30 a 20, este renglón baja con él en el
 * siguiente despliegue. No hay número que se pueda quedar viejo.
 *
 * SIN NADA QUE ENSEÑAR NO SE PINTA. Con el máximo en cero —ninguna bota con
 * descuento vivo— devuelve null y la barra vuelve a su tinta de siempre con
 * las promesas de envío. Es el punto 6 del encargo: no hay cintillo de ofertas
 * sin ofertas.
 */
export function CintilloSemana({ ahoraMs }: { ahoraMs: number }) {
  const { locale, t } = useLocale()
  const maximo = useDescuentoMaximo()
  const cierre = cierreCampana(locale)

  // Punto 6: sin una sola bota rebajada, este cintillo no existe.
  if (maximo <= 0) return null

  const partes = [
    t(`${llaveNombreEvento("semana")}`),
    t("semana.hasta").replace("{pct}", String(maximo)),
    cierre ? frase(t("semana.terminaCorto"), cierre) : null,
  ].filter(Boolean) as string[]

  /**
   * LA PROMESA DE ENTREGA, SOLO EL PRIMER DÍA.
   *
   * Va en su propio bloque de blanco sobre el rojo —el contraste más alto que
   * admite esta franja— porque es lo único que pide actuar HOY; el resto del
   * renglón informa. Y es la única frase de la barra que no la respalda
   * Shopify sino el calendario de la paquetería, así que se apaga sola a las
   * 00:00 del día siguiente (ver esPrimerDia()).
   */
  const navidad = esPrimerDia(ahoraMs)

  return (
    <Link
      href={RUTA_OFERTAS}
      className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-center"
      style={{ color: "#FFFFFF" }}
    >
      <span className="flex flex-wrap items-baseline justify-center gap-x-2 gap-y-0.5">
        {partes.map((texto, i) => (
          <span key={texto} className="flex items-baseline gap-x-2">
            {i > 0 && (
              <span aria-hidden className="opacity-50">
                ·
              </span>
            )}
            {/* El NOMBRE manda; los dos datos lo acompañan un punto por
                debajo y sin negrita. Con los tres en el mismo peso el renglón
                se leía como una lista de tres cosas sueltas. */}
            <span
              className={
                i === 0
                  ? "text-[13.5px] font-bold uppercase leading-tight tracking-[0.06em] md:text-[15px]"
                  : "text-[12.5px] uppercase leading-tight tracking-[0.04em] opacity-90 md:text-[13.5px]"
              }
            >
              {texto}
            </span>
          </span>
        ))}
      </span>
      {navidad && (
        <span className="bg-bg px-2.5 py-1 text-[12px] font-bold uppercase leading-tight tracking-[0.04em] text-text">
          {t("semana.navidad")}
        </span>
      )}
    </Link>
  )
}
