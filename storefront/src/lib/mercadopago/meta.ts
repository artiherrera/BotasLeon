import { createHash } from "node:crypto"
import { META_CAPI_TOKEN, META_PIXEL_ID } from "./config"

/**
 * Evento Purchase a la API de conversiones de Meta.
 *
 * SOLO CON PAGO APROBADO, y desde el SERVIDOR. El píxel del navegador no sirve
 * aquí: cuando el pago es por OXXO, el comprador cierra la pestaña y vuelve
 * tres días después —si vuelve—, así que el único momento en que se sabe de
 * verdad que hubo venta es cuando llega el aviso aprobado.
 *
 * EL MISMO `event_id` QUE EL PÍXEL, que es lo que pidió el dueño. Meta usa ese
 * id para darse cuenta de que el evento del navegador y el del servidor son el
 * mismo y no contar la venta dos veces. Se construye con el payment_id, que es
 * único y lo conocen los dos lados.
 *
 * LOS DATOS DE LA PERSONA VAN EN HASH, como exige Meta: correo y teléfono en
 * SHA-256 sobre el valor normalizado (minúsculas, sin espacios; el teléfono
 * solo dígitos con lada de país). Sin normalizar, el hash no empareja con
 * nada y el evento se pierde en silencio.
 *
 * SI FALLA, NO PASA NADA. Un evento de marketing perdido no puede tumbar la
 * creación de un pedido ya cobrado.
 */

const sha = (v: string) => createHash("sha256").update(v).digest("hex")

export async function purchaseAMeta(opciones: {
  pagoId: string | number
  valor: number
  moneda: string
  correo: string
  telefono: string
  nombre: string
  apellido: string
  cp: string
  ciudad: string
}): Promise<void> {
  if (!META_CAPI_TOKEN || !META_PIXEL_ID) return
  const o = opciones
  const telefono = `52${o.telefono.replace(/\D/g, "").slice(-10)}`

  const cuerpo = {
    data: [
      {
        event_name: "Purchase",
        event_time: Math.floor(Date.now() / 1000),
        // El mismo id en los dos lados: así Meta no cuenta la venta dos veces.
        event_id: `mp-${o.pagoId}`,
        action_source: "website",
        user_data: {
          em: [sha(o.correo.trim().toLowerCase())],
          ph: [sha(telefono)],
          fn: [sha(o.nombre.trim().toLowerCase())],
          ln: [sha(o.apellido.trim().toLowerCase())],
          zp: [sha(o.cp.trim())],
          ct: [sha(o.ciudad.trim().toLowerCase().replace(/\s+/g, ""))],
          country: [sha("mx")],
        },
        custom_data: { currency: o.moneda, value: o.valor },
      },
    ],
  }

  try {
    await fetch(
      `https://graph.facebook.com/v21.0/${META_PIXEL_ID}/events?access_token=${encodeURIComponent(META_CAPI_TOKEN)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cuerpo),
        cache: "no-store",
      }
    )
  } catch (e) {
    console.warn("[mercadopago] Purchase a Meta falló:", (e as Error).message)
  }
}
