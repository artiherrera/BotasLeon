import { NextResponse } from "next/server"
import { asegurarOfertas, generado, mapaOfertas } from "@/lib/ofertas/datos"

/**
 * GET /api/descuentos — lo que cuesta hoy cada bota, para el NAVEGADOR.
 *
 * Esto se servía como `/descuentos.json`, un archivo estático del build. Lo
 * leen los componentes de cliente que pintan precios sin pasar por el
 * servidor (hoy, «Visto recientemente»). Al mover la foto a tiempo de
 * ejecución ese archivo desapareció, y con él habría desaparecido el
 * descuento en esas tarjetas: aquí vuelve, y vivo.
 *
 * MISMA FUENTE QUE EL HTML. Los precios salen de `mapaOfertas()`, que es la
 * misma función que alimenta al servidor. Con dos caminos distintos, el HTML
 * y el navegador podrían discrepar en un precio — y ese es justo el error que
 * no se puede cometer aquí.
 *
 * DINÁMICA A PROPÓSITO: si se prerenderizara volvería a ser una foto del
 * build, que es de donde venimos.
 *
 * `s-maxage=300` suma hasta cinco minutos de CDN a los diez del servidor.
 * Peor caso quince, el techo del encargo, y en la práctica menos porque los
 * dos relojes no arrancan a la vez.
 */
export const dynamic = "force-dynamic"

export async function GET() {
  await asegurarOfertas()
  return NextResponse.json(
    { generado: generado(), productos: mapaOfertas() },
    { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } }
  )
}
