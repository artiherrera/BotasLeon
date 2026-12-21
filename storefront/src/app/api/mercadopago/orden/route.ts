import { NextResponse } from "next/server"
import { MP_ACTIVO } from "@/lib/mercadopago/config"
import { verificarCarrito, cuentasCuadran } from "@/lib/mercadopago/carrito"
import { guardarIntento, type Intento } from "@/lib/mercadopago/almacen"
import { crearOrden } from "@/lib/mercadopago/api"
import { ESTADOS_MX } from "@/lib/mercadopago/estados-mx"
import { randomUUID } from "node:crypto"

/**
 * POST /api/mercadopago/orden
 *
 * Recibe el formulario y el ID del carrito, arma la preferencia de pago y
 * devuelve a dónde mandar al comprador.
 *
 * EL NAVEGADOR NO MANDA NI UN PRECIO. Manda el id del carrito y los datos de
 * envío, nada más. Todo importe se relee desde Shopify aquí dentro; si
 * viniera del cliente, cualquiera podría comprar una bota de $7,199 por $1.
 */

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const CP_MX = /^\d{5}$/
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

type Cuerpo = {
  cartId?: string
  comprador?: Record<string, string>
}

/** Devuelve el primer problema encontrado, o null si el formulario está bien. */
function revisarFormulario(c: Record<string, string>): string | null {
  const obligatorios: [string, string][] = [
    ["nombre", "el nombre"],
    ["apellido", "el apellido"],
    ["correo", "el correo"],
    ["telefono", "el teléfono"],
    ["calle", "la calle y número"],
    ["colonia", "la colonia"],
    ["cp", "el código postal"],
    ["ciudad", "la ciudad"],
    ["estado", "el estado"],
  ]
  for (const [campo, nombre] of obligatorios) {
    if (!c[campo] || !c[campo].trim()) return `Falta ${nombre}.`
  }
  if (!CORREO.test(c.correo)) return "El correo no se ve bien."
  // Diez dígitos es un teléfono mexicano. Se aceptan espacios y guiones.
  if (c.telefono.replace(/\D/g, "").length !== 10) return "El teléfono debe tener 10 dígitos."
  if (!CP_MX.test(c.cp.trim())) return "El código postal debe tener 5 dígitos."
  if (!ESTADOS_MX[c.estado]) return "Elige un estado de la lista."
  return null
}

export async function POST(req: Request) {
  if (!MP_ACTIVO) {
    return NextResponse.json({ error: "El pago por Mercado Pago no está activo." }, { status: 503 })
  }

  let cuerpo: Cuerpo
  try {
    cuerpo = (await req.json()) as Cuerpo
  } catch {
    return NextResponse.json({ error: "Petición mal formada." }, { status: 400 })
  }

  const cartId = cuerpo.cartId
  const comprador = cuerpo.comprador ?? {}
  if (!cartId) return NextResponse.json({ error: "Falta el carrito." }, { status: 400 })

  const problema = revisarFormulario(comprador)
  if (problema) return NextResponse.json({ error: problema }, { status: 400 })

  try {
    // EL PRECIO, DESDE SHOPIFY.
    const carrito = await verificarCarrito(cartId)
    if (!carrito) {
      return NextResponse.json({ error: "Tu carrito está vacío o caducó." }, { status: 409 })
    }

    // "Si el total del carrito y el de la preferencia no cuadran, no se crea
    // la preferencia" — encargo del dueño, y ya cazó un fallo de verdad.
    const cuadre = cuentasCuadran(carrito)
    if (!cuadre.ok) {
      console.error(
        `[mercadopago] NO se crea la preferencia: suma ${cuadre.suma} vs carrito ${carrito.total}`
      )
      return NextResponse.json(
        { error: "No pudimos confirmar el total. Vuelve a intentarlo o escríbenos por WhatsApp." },
        { status: 409 }
      )
    }

    const intento: Intento = {
      referencia: randomUUID(),
      creado: new Date().toISOString(),
      total: carrito.total,
      moneda: carrito.moneda,
      lineas: carrito.lineas,
      cupones: carrito.cupones,
      comprador: {
        nombre: comprador.nombre.trim(),
        apellido: comprador.apellido.trim(),
        correo: comprador.correo.trim().toLowerCase(),
        telefono: comprador.telefono.replace(/\D/g, "").slice(-10),
        calle: comprador.calle.trim(),
        colonia: comprador.colonia.trim(),
        cp: comprador.cp.trim(),
        ciudad: comprador.ciudad.trim(),
        estado: comprador.estado,
      },
    }

    // Se guarda ANTES de mandar a pagar: si se guardara después y el cliente
    // pagara rapidísimo, el aviso podría llegar antes que el registro.
    await guardarIntento(intento)

    const url = new URL(req.url)
    const urlBase = `${url.protocol}//${url.host}`
    /**
     * El aviso NO se configura aquí: la API de Orders rechaza
     * `notification_url` en el cuerpo. La URL del webhook se pone UNA VEZ en
     * el panel de Mercado Pago, en la aplicación. Si nadie la pone, los pagos
     * se cobran y jamás se convierten en pedidos.
     */
    const orden = await crearOrden({ intento, urlBase })
    if (!orden.checkout_url) throw new Error("Mercado Pago no devolvió checkout_url")

    return NextResponse.json({
      checkout_url: orden.checkout_url,
      orden: orden.id,
      referencia: intento.referencia,
    })
  } catch (e) {
    console.error("[mercadopago] creación de la orden falló:", (e as Error).message)
    return NextResponse.json(
      { error: "No pudimos iniciar el pago. Inténtalo de nuevo." },
      { status: 500 }
    )
  }
}
