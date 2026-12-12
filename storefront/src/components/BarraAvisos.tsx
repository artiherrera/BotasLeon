"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import { useT } from "@/lib/i18n/context"
import { LocalizedLink as Link } from "@/components/LocalizedLink"
import { PROMESAS_BARRA } from "@/lib/promesas"
import { formatoCuentaRegresiva, restante, type Restante, PROMO_PAR } from "@/lib/promocion"
import { cuentaTemporada } from "@/lib/temporada"
import { CintilloTemporada } from "./CintilloTemporada"
import { CintilloSemana } from "./CintilloSemana"
import { useDescuentoMaximo } from "@/lib/ofertas/contexto"
import { fondoTemporada } from "@/lib/ofertas/temas"

/**
 * Barra de avisos: la promoción con su cuenta regresiva, y tres promesas.
 *
 * Sustituye a la marquesina negra de cuatro mensajes en bucle. La marquesina se
 * fue por una razón que sigue valiendo: lo que se mueve no se lee — cuando el
 * ojo llega a la línea que le interesaba, ya pasó. Aquí lo único que cambia es
 * el reloj, y cambia porque su trabajo es meter prisa.
 *
 * Cuáles son las tres promesas las decide el MERCADO (ver PROMESAS_BARRA en
 * lib/promesas.ts), nunca el idioma: botasleon.com/es es venta de Estados
 * Unidos, y "3 meses sin intereses" ahí sería una promesa que el checkout en
 * dólares no puede cumplir. La promoción del 10%, en cambio, va en los dos
 * mercados: el registro no depende de la moneda.
 *
 * TEMATIZADA MIENTRAS DURA UNA CAMPAÑA, y solo entonces. Es la misma barra
 * —misma altura, mismo sitio, mismas promesas a la derecha— pintada del color
 * de la temporada y con su cintillo en el hueco donde va la promoción: el
 * nombre, lo que ofrece y el cronómetro. Cuando la campaña termina,
 * cuentaTemporada() devuelve null y la barra vuelve sola a su tinta.
 *
 * ⚠️ QUE LA BARRA SE APAGUE SOLA NO SIGNIFICA QUE EL SITIO SE APAGUE SOLO. El
 * reloj de aquí vive en el navegador; los PRECIOS se hornean en el build y
 * Amplify no los regenera. Al cerrar el Buen Fin esta barra desapareció sola
 * a medianoche mientras el catálogo siguió 19 horas con los tachados puestos
 * —y que la barra ya estuviera limpia fue justo lo que lo disimuló—. Cerrar
 * una campaña EXIGE desplegar.
 *
 * TINTA DE FONDO Y LA PROMOCIÓN EN NEGATIVO. En un sitio entero de crema lo que
 * llama la atención es lo oscuro, y dentro de lo oscuro, lo claro: la promoción
 * es un bloque de crema con la tinta encima, que es el contraste más alto que
 * existe en esta paleta (15.87:1 en los dos sentidos).
 */
export function BarraAvisos() {
  const t = useT()
  // El reloj, como "store externo": el HTML es estático y se hornea en el
  // build, así que el servidor no sabe qué hora es cuando alguien abre la
  // página; su instantánea es null y el contador aparece al hidratar, sin
  // desajuste. El navegador se suscribe a un tic por segundo. Antes esto era
  // un useState + setState dentro del efecto, que React marca como error.
  const ahora = useSyncExternalStore(
    (avisa) => {
      const id = setInterval(avisa, 1000)
      return () => clearInterval(id)
    },
    () => Math.floor(Date.now() / 1000),
    () => null
  )
  const ahoraMs = ahora === null ? null : ahora * 1000
  const queda: Restante | null = ahoraMs === null ? null : restante(ahoraMs)
  const maximoOferta = useDescuentoMaximo()

  // Cuando vence, la promoción desaparece sola. Es la mitad del trabajo de una
  // promoción con fecha: un sitio que sigue prometiendo un descuento terminado
  // se gana un cliente enojado en el checkout.
  const hayPromo = queda !== null

  // La campaña manda sobre lo demás mientras dura: es el único mensaje de la
  // barra, porque apilarle encima el segundo par y el 10% convierte el aviso
  // en una lista que nadie lee. Las otras promociones siguen anunciándose
  // donde deciden la venta: la tarjeta y la ficha.
  const enCampana = ahoraMs === null ? null : cuentaTemporada(ahoraMs)

  /**
   * SIN UNA SOLA BOTA REBAJADA, LA CAMPAÑA NO SE ANUNCIA.
   *
   * Es el punto 6 del encargo de las ofertas de la semana, y aquí es donde
   * tiene que vivir: no basta con que el cintillo devuelva null, porque esta
   * barra también se pinta del color de la campaña y le quita los meses sin
   * intereses a la lista de promesas. Con el máximo en cero quedaría una
   * franja roja con tres promesas de envío dentro, que es peor que no tener
   * campaña.
   *
   * SOLO PARA "semana". Las campañas con antesala —Black Friday— anuncian a
   * propósito antes de tener nada que simular: ahí el cintillo enseña las
   * fechas y el porcentaje prometido a mano, y apagarlo por tener el máximo en
   * cero rompería la antesala.
   */
  const temporada =
    enCampana && enCampana.evento === "semana" && maximoOferta <= 0 ? null : enCampana

  // EN MÓVIL, UNA PROMESA A LA VEZ. Debajo de `sm` las tres se escondían y
  // quedaba solo la promoción; cuando la promoción venció (15 sep), la barra
  // se quedó como una franja negra de 48px sin nada adentro, y un cliente en
  // Android la reportó como "la parte de arriba se ve cortada" (2026-09-17).
  // Ahora se enseña una promesa y cada 4 s se releva por la siguiente, en su
  // sitio y con un fundido: no es la marquesina que se quitó —nada se
  // desplaza, cada promesa se lee entera mientras está—. El HTML trae la
  // primera; el relevo empieza al montar, así que no hay desajuste de
  // hidratación.
  const [cual, setCual] = useState(0)
  useEffect(() => {
    if (PROMESAS_BARRA.length < 2) return
    const id = setInterval(() => setCual((i) => (i + 1) % PROMESAS_BARRA.length), 4000)
    return () => clearInterval(id)
  }, [])

  // Sin promoción y sin promesas no hay barra: una franja de tinta vacía es
  // justo lo que se está arreglando.
  if (!temporada && !hayPromo && !PROMO_PAR.activa && PROMESAS_BARRA.length === 0) return null

  // Mientras dura la campaña, los meses sin intereses ya los dice el cintillo:
  // repetirlos en la lista de promesas sería decirlo dos veces en el mismo
  // renglón.
  const promesas = temporada
    ? PROMESAS_BARRA.filter((llave) => llave !== "aviso.mxMeses")
    : PROMESAS_BARRA

  return (
    <div
      className={temporada ? "text-white" : "bg-text text-bg"}
      style={temporada ? { backgroundColor: fondoTemporada(temporada.evento) } : undefined}
    >
      {/* AIRE APRETADO, y medido. Con gap-y-1.5 y py-2.5 la barra llegaba a
          143px en un teléfono al sumarle el aviso de aranceles — a un píxel
          de los 144 que ya hubo que corregir una vez (ver la nota del gap en
          CintilloTemporada.tsx). Aquí cada unidad se paga en todos los
          renglones a la vez, que es lo que hace que estos 6px valgan. */}
      <div className="contenedor flex min-h-12 flex-wrap items-center justify-center gap-x-4 gap-y-1 py-2 text-center">
        {/* LA PROMOCIÓN DEL PAR, sin reloj: el dueño la puso sin fecha de
            término (2026-09-24). Va en el mismo bloque de crema sobre tinta
            que usaba la del 10% —el contraste más alto de la paleta— y lleva
            enlace, porque un aviso que no se puede tocar obliga a buscar.
            Para apagarlo: PROMO_PAR.activa = false en lib/promocion.ts. */}
        {/* DOS CINTILLOS, UNA BARRA. La franja de Black Friday lleva lockup y
            cronómetro; la de las ofertas de la semana es un renglón sin reloj,
            porque el dueño la pidió sin cuenta regresiva. Ver
            CintilloSemana.tsx, que explica por qué no es una bandera del
            otro. */}
        {temporada && ahoraMs !== null && (
          temporada.evento === "semana" ? (
            <CintilloSemana ahoraMs={ahoraMs} />
          ) : (
            <CintilloTemporada cuenta={temporada} />
          )
        )}

        {!temporada && PROMO_PAR.activa && (
          <p className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 bg-bg px-4 py-1.5 text-text">
            <span className="text-[13px] font-bold uppercase tracking-[0.06em] leading-tight">
              {t("promoPar.barra")}
            </span>
            <Link
              href={PROMO_PAR.href}
              className="text-[12px] uppercase tracking-[0.1em] leading-tight underline underline-offset-4"
            >
              {t("promoPar.barraCta")}
            </Link>
          </p>
        )}

        {!temporada && hayPromo && (
          <p className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 bg-bg px-4 py-1.5 text-text">
            <span className="text-[13px] font-bold uppercase tracking-[0.06em] leading-tight">
              {t("promo.texto")}
            </span>
            <span className="text-[12px] uppercase tracking-[0.1em] leading-tight opacity-60">
              {t("promo.termina")}
            </span>
            {/* El reloj va MÁS GRANDE que su rótulo: es el número el que mete
                prisa, no la palabra. tabular-nums evita que los dígitos cambien
                de ancho cada segundo y hagan temblar la barra entera. */}
            <span
              className="text-[16px] font-bold leading-none tabular-nums"
              aria-live="off"
            >
              {formatoCuentaRegresiva(queda)}
            </span>
          </p>
        )}

        {/* Alto MÍNIMO, no fijo, y las promesas envuelven en vez de cortarse: en
            un teléfono de 360px no caben en un renglón, y con `truncate` la
            última saldría con puntos suspensivos en TODOS los teléfonos.

            Debajo de `sm` las tres promesas de golpe se comían 90px de un
            teléfono antes de que se viera una sola bota: ahí va una a la vez
            (el <p> de abajo) y la lista completa solo desde `sm`. Las
            promesas siguen estando bajo el botón de compra en cada ficha, que
            es donde de verdad deciden la venta. */}
        {/* DURANTE UNA CAMPAÑA, EN TELÉFONO, SE ENSEÑA UNA SOLA Y QUIETA.
            Antes la fila entera desaparecía mientras había campaña, y eso
            dejaba el aviso de aranceles —que el dueño pidió el 2026-11-19
            justamente para el cintillo— invisible en teléfono hasta que
            terminara la rebaja. Visible en escritorio y no en el teléfono es
            no estar: la mayoría entra por ahí.

            QUIETA y no en relevo: al lado de un cronómetro que ya cambia cada
            segundo, un texto que además se releva cada cuatro convierte la
            barra en algo que no se puede leer. Y la PRIMERA de la lista, que
            en cada mercado es la que más pesa —los aranceles en EE.UU., el
            envío gratis en México—; el orden lo fija PROMESAS_BARRA en
            lib/promesas.ts, así que cambiar cuál se enseña es moverla ahí.

            La promoción del par y la del 10% siguen tapándola: esas ya ocupan
            el mismo renglón con su propio bloque de crema sobre tinta. */}
        {promesas.length > 0 && (
          <p
            className={`text-[13.5px] leading-snug sm:hidden ${
              PROMO_PAR.activa || hayPromo ? "hidden" : ""
            }`}
            aria-live="off"
          >
            {/* La `key` cambia con la promesa: React vuelve a montar el span y
                la animación de entrada corre otra vez. */}
            <span key={temporada ? "fija" : cual} className="relevo inline-block">
              {t(temporada ? promesas[0] : promesas[cual % promesas.length])}
            </span>
          </p>
        )}
        <ul className="hidden flex-wrap items-center justify-center gap-x-3 gap-y-0.5 sm:flex">
          {promesas.map((llave, i) => (
            <li key={llave} className="flex items-center gap-x-3">
              {i > 0 && (
                <span aria-hidden className="opacity-40">
                  ·
                </span>
              )}
              <span className="text-[13.5px] leading-snug">{t(llave)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
