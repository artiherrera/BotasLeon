import { cabecerasFirmadas, credencialesDelEntorno } from "@/lib/aws/firmar"
import { AWS_REGION, TABLA_PAGOS } from "./config"

/**
 * Dónde viven los intentos de pago y el candado de "un pago, un pedido".
 *
 * ── POR QUÉ HACE FALTA UN ALMACÉN ─────────────────────────────────────────
 *
 * Entre que el cliente se va a Mercado Pago y vuelve el aviso de que pagó
 * pasan desde segundos (tarjeta) hasta TRES DÍAS (OXXO). En ese hueco hay que
 * recordar qué iba a comprar, a qué precio y a dónde se le manda — y el aviso
 * de Mercado Pago no trae nada de eso, solo un id de pago.
 *
 * Y hace falta un CANDADO: Mercado Pago reintenta los avisos, y dos avisos del
 * mismo pago no pueden crear dos pedidos. Un `tag` en Shopify no sirve de
 * candado porque su índice es consistente a destiempo: dos avisos casi
 * simultáneos no se ven el uno al otro y salen dos pedidos. DynamoDB sí tiene
 * la primitiva correcta —escritura condicional—, que o la gana uno o la gana
 * el otro, nunca los dos.
 *
 * ── POR QUÉ AQUÍ Y NO EN LA BASE DE DATOS DEL PROYECTO ────────────────────
 *
 * La RDS de BotasLeon está PARADA a propósito, y hay un horario que la vuelve
 * a parar cada 12 horas si AWS la reenciende sola. Despertarla para esto sería
 * pagar una base de datos entera por tres operaciones.
 *
 * ── EL CONTENIDO VA COMO JSON EN UN SOLO ATRIBUTO ─────────────────────────
 *
 * A propósito. Escribir el serializador de DynamoDB completo —con sus S, N, L,
 * M, BOOL anidados— es bastante código y cada rama es una oportunidad de
 * equivocarse con dinero de por medio. Aquí nada se consulta por campo: se lee
 * el intento entero por su clave y ya. Un JSON es más simple y más difícil de
 * romper.
 *
 * ── SE LIMPIA SOLO ────────────────────────────────────────────────────────
 *
 * Cada registro lleva `expira` (epoch en segundos) y la tabla tiene TTL
 * activado: los intentos abandonados se borran a los 30 días sin que nadie
 * haga nada. Los candados también: para entonces Mercado Pago ya no reintenta.
 */

const HOST = `dynamodb.${AWS_REGION}.amazonaws.com`
const DIAS_30 = 30 * 24 * 60 * 60

/** Una bota dentro del intento, ya con su precio verificado contra Shopify. */
export type LineaIntento = {
  variantId: string
  cantidad: number
  /** Lo que la caja de Shopify cobra por UNA, ya con descuentos. */
  precioUnitario: number
  titulo: string
  /** La talla, que en este catálogo es atributo de línea y no variante. */
  atributos: { clave: string; valor: string }[]
}

export type Intento = {
  referencia: string
  creado: string
  total: number
  moneda: string
  lineas: LineaIntento[]
  /**
   * Los cupones que traía el carrito. Van SOLO para dejarlos por escrito en el
   * pedido: el descuento ya está repartido en el precio de cada línea (ver
   * carrito.ts), así que volver a aplicarlos en Shopify lo descontaría dos
   * veces. Opcional porque los intentos guardados antes del 2026-12-21 no lo
   * traen y siguen siendo válidos.
   */
  cupones?: string[]
  comprador: {
    nombre: string
    apellido: string
    correo: string
    telefono: string
    calle: string
    colonia: string
    cp: string
    ciudad: string
    estado: string
  }
  preferenciaId?: string
}

type RespuestaDynamo = { Item?: Record<string, { S?: string; N?: string }> }

async function llamar(objetivo: string, cuerpo: unknown): Promise<RespuestaDynamo> {
  const credenciales = credencialesDelEntorno()
  if (!credenciales) throw new Error("sin credenciales de AWS en el entorno")
  const texto = JSON.stringify(cuerpo)
  const res = await fetch(`https://${HOST}/`, {
    method: "POST",
    headers: cabecerasFirmadas({
      servicio: "dynamodb",
      region: AWS_REGION,
      host: HOST,
      objetivo: `DynamoDB_20120810.${objetivo}`,
      cuerpo: texto,
      credenciales,
    }),
    body: texto,
  })
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown> & RespuestaDynamo
  if (!res.ok) {
    const tipo = String(json.__type ?? "")
    const err = new Error(`DynamoDB ${objetivo} ${res.status}: ${tipo} ${String(json.message ?? "")}`)
    ;(err as Error & { tipo?: string }).tipo = tipo
    throw err
  }
  return json
}

const expiracion = () => String(Math.floor(Date.now() / 1000) + DIAS_30)

/** Guarda el intento antes de mandar al cliente a Mercado Pago. */
export async function guardarIntento(intento: Intento): Promise<void> {
  await llamar("PutItem", {
    TableName: TABLA_PAGOS,
    Item: {
      clave: { S: `intento#${intento.referencia}` },
      datos: { S: JSON.stringify(intento) },
      expira: { N: expiracion() },
    },
  })
}

/** Lee el intento cuando llega el aviso de pago. */
export async function leerIntento(referencia: string): Promise<Intento | null> {
  const r = await llamar("GetItem", {
    TableName: TABLA_PAGOS,
    Key: { clave: { S: `intento#${referencia}` } },
    ConsistentRead: true,
  })
  const datos = r.Item?.datos?.S
  return datos ? (JSON.parse(datos) as Intento) : null
}

/**
 * EL CANDADO. Devuelve true si ESTA llamada es la que puede crear el pedido.
 *
 * La condición `attribute_not_exists` la resuelve DynamoDB de forma atómica:
 * de dos avisos simultáneos del mismo pago, uno recibe true y el otro false.
 * No hay ventana en la que los dos crean que les toca.
 */
export async function tomarCandado(pagoId: string, referencia: string): Promise<boolean> {
  try {
    await llamar("PutItem", {
      TableName: TABLA_PAGOS,
      Item: {
        clave: { S: `pago#${pagoId}` },
        referencia: { S: referencia },
        tomado: { S: new Date().toISOString() },
        expira: { N: expiracion() },
      },
      ConditionExpression: "attribute_not_exists(clave)",
    })
    return true
  } catch (e) {
    const tipo = (e as Error & { tipo?: string }).tipo ?? ""
    if (tipo.includes("ConditionalCheckFailed")) return false
    throw e
  }
}

/** Anota qué pedido salió de este pago, para poder responder a un aviso repetido. */
export async function anotarPedido(pagoId: string, pedidoId: string): Promise<void> {
  await llamar("UpdateItem", {
    TableName: TABLA_PAGOS,
    Key: { clave: { S: `pago#${pagoId}` } },
    UpdateExpression: "SET pedido = :p",
    ExpressionAttributeValues: { ":p": { S: pedidoId } },
  })
}

/** Qué pedido se creó ya para este pago, si es que se creó. */
export async function pedidoDePago(pagoId: string): Promise<string | null> {
  const r = await llamar("GetItem", {
    TableName: TABLA_PAGOS,
    Key: { clave: { S: `pago#${pagoId}` } },
    ConsistentRead: true,
  })
  return r.Item?.pedido?.S ?? null
}

/**
 * Suelta el candado. Solo para cuando se tomó y DESPUÉS falló la creación del
 * pedido: sin esto, el reintento de Mercado Pago se encontraría el candado
 * puesto, creería que ya está hecho y el cliente se quedaría pagado y sin
 * pedido — el peor final posible.
 */
export async function soltarCandado(pagoId: string): Promise<void> {
  await llamar("DeleteItem", {
    TableName: TABLA_PAGOS,
    Key: { clave: { S: `pago#${pagoId}` } },
    ConditionExpression: "attribute_not_exists(pedido)",
  }).catch(() => {})
}
