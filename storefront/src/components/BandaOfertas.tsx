import { LocalizedLink as Link } from "@/components/LocalizedLink"
import { SiLaOfertaVive } from "@/components/SiLaOfertaVive"
import { T } from "@/components/T"
import { descuentoMaximo, cuantasConOferta } from "@/lib/ofertas/datos"
import { fondoTemporada } from "@/lib/ofertas/temas"
import type { Evento } from "@/lib/ofertas/config"
import {
  eventoAnunciado,
  eventoActual,
  llaveNombreEvento,
  enAntesala,
  DESCUENTO_ANUNCIADO,
  DIA_INICIO,
  DIA_FIN,
  ROJO_OFERTA,
  RUTA_OFERTAS,
} from "@/lib/ofertas/config"

/**
 * La banda de temporada de la portada: cuánto se baja y a dónde ir a verlo.
 *
 * Va ARRIBA DE TODO, antes de la foto grande, que es donde la pidió el spec.
 * Es lo primero que ve quien llega a la portada durante la campaña.
 *
 * NO REPITE EL CINTILLO DE ARRIBA, aunque compartan color. El cintillo vive en
 * la cabecera, se ve en todas las páginas y lleva el reloj; esto es un bloque
 * de la portada con el número grande y un botón. Uno es un aviso permanente;
 * el otro, la puerta.
 *
 * EL NÚMERO SALE DE LA SIMULACIÓN, no de un texto escrito a mano: es el mayor
 * descuento que Shopify cobró de verdad al meter cada bota a un carrito (ver
 * lib/ofertas/datos.ts). Si mañana no hay ninguna oferta, `descuentoMaximo`
 * devuelve 0, esto no se pinta y la portada vuelve a empezar por la foto.
 * Lo mismo pasa con el interruptor apagado.
 *
 * SOBRE EL ROJO NO HAY TEXTO CHICO más abajo de lo que aguanta: el blanco
 * sobre #C8102E da 5.89:1, holgado para la AA incluso en texto normal.
 */
/**
 * LAS CAMPAÑAS QUE YA SE ANUNCIAN SOLAS EN LA BARRA DE ARRIBA.
 *
 * Esta banda nació junto al cintillo del Buen Fin y del Black Friday, y los
 * dos se repartían el trabajo: arriba el CRONÓMETRO, aquí el número grande.
 * Eran cosas distintas y por eso cabían las dos.
 *
 * "Ofertas de la semana" no tiene cronómetro —el dueño pidió que no lo
 * hubiera—, así que su cintillo dice exactamente lo que dice esta banda. En el
 * teléfono eso se vio medido el 2026-12-13 en la portada en vivo: 116px de
 * rojo arriba, 56 de cabecera, y otros 127 de rojo repitiendo la misma frase.
 * 243px de 844, el 29% de la primera pantalla, para decir dos veces lo mismo.
 *
 * El dueño lo llamó por su nombre: "creo que exageraste". Y la cuenta le daba
 * la razón: el volumen estaba calibrado para un Black Friday, no para un 20%
 * en dos botas de ciento cuarenta y dos.
 *
 * MANDA EL CINTILLO Y NO LA BANDA porque el cintillo sale en TODAS las
 * páginas: quitar la banda cuesta un bloque en la portada, quitar el cintillo
 * dejaría el resto del sitio sin anuncio.
 *
 * La lista es por evento, no un `return null` a secas, para que el día que
 * vuelva una campaña con cronómetro la banda vuelva sola a su sitio.
 */
const YA_LO_DICE_EL_CINTILLO: Evento[] = ["semana"]

export function BandaOfertas() {
  const antesala = enAntesala()
  const maximo = antesala ? DESCUENTO_ANUNCIADO : descuentoMaximo()
  // Ni campaña anunciada ni descuentos vivos: la portada empieza por la foto.
  if (maximo <= 0) return null
  // Ya está dicho 56px más arriba, y con las mismas palabras.
  if (YA_LO_DICE_EL_CINTILLO.includes(eventoActual())) return null

  const cuantas = antesala ? 0 : cuantasConOferta()
  const evento = eventoActual()
  /**
   * EL COLOR LO PONE LA TEMPORADA, no una constante fija.
   *
   * Iba siempre en ROJO_OFERTA, que era el rojo del Buen Fin. Con el cintillo
   * de arriba ya en negro de campaña, esta banda roja justo debajo parecía de
   * otra tienda —comprobado en pantalla antes de cambiarlo—. En antesala manda
   * el evento ANUNCIADO: la campaña aún no empieza, pero la banda ya habla de
   * ella.
   *
   * ESTE NOMBRE SE HORNEA EN EL BUILD. La banda es un componente de servidor,
   * así que `eventoActual()` lee la hora del build: al pasar de Black Friday a
   * Cyber Monday a medianoche, la portada sigue diciendo el nombre viejo hasta
   * que alguien despliegue. El cintillo de arriba, que es de cliente, sí se
   * renombra solo — y verlo cambiar ahí es justo lo que puede hacer creer que
   * el sitio entero ya se enteró.
   */
  const colorTemporada = fondoTemporada(antesala ? eventoAnunciado() : evento)

  return (
    /* Pasada la fecha de fin, la banda se va sola: es de servidor y el HTML
       esta horneado, asi que sin esto seguiria prometiendo un porcentaje
       muerto hasta el siguiente despliegue. */
    <SiLaOfertaVive>
    <section style={{ backgroundColor: colorTemporada }} className="text-white">
      <Link
        href={RUTA_OFERTAS}
        className="group contenedor flex flex-wrap items-center justify-center gap-x-6 gap-y-3 py-5 text-center md:justify-between md:text-left"
      >
        <div className="flex flex-wrap items-baseline justify-center gap-x-4 gap-y-1 md:justify-start">
          <p className="text-[13px] font-bold uppercase leading-none tracking-[0.14em]">
            {/* ANTES DE QUE EMPIECE se anuncia la campaña con su nombre y sus
                fechas; ya empezada, el nombre de la temporada basta porque el
                reloj del cintillo de arriba ya dice cuánto queda. */}
            {antesala ? <T k="oferta.antesalaTitulo" /> : <T k={llaveNombreEvento(evento)} />}
          </p>
          <p
            className="font-bold uppercase leading-none tracking-[0.01em] tabular-nums"
            style={{ fontSize: "clamp(1.5rem, 3.4vw, 2.25rem)" }}
          >
            <T k="oferta.hasta" vars={{ pct: String(maximo) }} />
          </p>
          {/* Ya empezada: cuántas botas, que convierte una promesa en un
              hecho comprobable. En antesala no hay ninguna todavía, así que
              lo que se dice son las FECHAS — que es el dato que falta. */}
          <p className="text-[14px] leading-none opacity-90">
            {antesala ? (
              <T
                k="oferta.antesalaFechas"
                vars={{ ini: String(DIA_INICIO), fin: String(DIA_FIN) }}
              />
            ) : (
              <T k="oferta.cuantas" vars={{ n: String(cuantas) }} />
            )}
          </p>
        </div>

        <span className="inline-flex items-center gap-2 bg-bg px-5 py-2.5 text-[14px] font-bold uppercase leading-none tracking-[0.06em] transition-transform duration-[180ms] group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
          style={{ color: colorTemporada }}
        >
          <T k="oferta.verOfertas" />
          <span aria-hidden>→</span>
        </span>
      </Link>
    </section>
    </SiLaOfertaVive>
  )
}
