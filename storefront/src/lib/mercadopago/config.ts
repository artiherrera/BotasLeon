import { isMX } from "@/lib/market"

/**
 * Mercado Pago Checkout Pro — la caja de México.
 *
 * ── QUÉ ES ESTO Y POR QUÉ EXISTE ──────────────────────────────────────────
 *
 * Desde el 2026-12-18, por encargo del dueño, México deja de cobrar por el
 * checkout de Shopify y pasa a cobrar por Mercado Pago Checkout Pro. El
 * comprador llena un formulario corto EN EL SITIO, el servidor arma una
 * preferencia de pago con el precio que diga el carrito de Shopify, y Mercado
 * Pago se encarga del cobro. Cuando el pago queda `approved`, un webhook crea
 * el pedido en Shopify con la Admin API.
 *
 * Estados Unidos NO cambia: sigue yendo al checkout de Shopify, que cobra en
 * dólares con tarjeta, Apple Pay y PayPal.
 *
 * ── EL INTERRUPTOR, QUE ES LA PIEZA MÁS IMPORTANTE DE ESTE ARCHIVO ────────
 *
 * `MP_ACTIVO` manda DOS cosas a la vez, y por eso vive en un solo sitio:
 *
 *   1. si se pinta el botón "Pagar con Mercado Pago" en México, y
 *   2. si se ESCONDE el botón que va al checkout de Shopify en México.
 *
 * Una sola bandera para las dos porque la alternativa —dos banderas— deja
 * abierta la peor combinación posible: la que esconde el botón viejo sin
 * encender el nuevo, o sea **botasleon.mx sin ninguna forma de comprar**. Con
 * esto, mientras falten credenciales el sitio se queda exactamente como está
 * hoy y el comprador ni se entera.
 *
 * Por eso tampoco hay una variable tipo `MP_ENCENDIDO=true`: el interruptor no
 * se declara, se DEDUCE de tener lo necesario para cobrar. Si mañana alguien
 * borra el token por error, México vuelve solo al checkout de Shopify en vez
 * de quedarse con un botón que lleva a una pantalla rota.
 *
 * ── LAS CREDENCIALES NUNCA VAN EN EL CÓDIGO ───────────────────────────────
 *
 * Todas salen del entorno y hoy están vacías a propósito —las crea Kathya—.
 * En Amplify se cargan como variables de entorno de la rama `mx`; ver
 * amplify.yml. El access token y el secreto del webhook son SECRETOS: no
 * llevan prefijo NEXT_PUBLIC_ y no pueden llegar nunca al navegador.
 */

/** Token privado de Mercado Pago. SECRETO: solo servidor. */
export const MP_ACCESS_TOKEN = process.env.MP_ACCESS_TOKEN ?? ""

/**
 * Clave pública de Mercado Pago. Checkout Pro por redirección no la necesita
 * —se usa para el SDK de tarjeta en el sitio, que aquí no se usa—, pero el
 * encargo la pide guardada y cuesta cero dejarla lista.
 */
export const MP_PUBLIC_KEY = process.env.NEXT_PUBLIC_MP_PUBLIC_KEY ?? ""

/**
 * Secreto de firma del webhook. SECRETO.
 *
 * Sin esto NO se procesa ningún aviso: un webhook sin verificar es una puerta
 * abierta para que cualquiera invente un pago aprobado y se lleve unas botas.
 * Ver `firmaValida()` en ./firma.ts.
 */
export const MP_WEBHOOK_SECRET = process.env.MP_WEBHOOK_SECRET ?? ""

/** Token de la Admin API de Shopify, con write_orders y write_inventory. SECRETO. */
export const SHOPIFY_ADMIN_TOKEN = process.env.SHOPIFY_ADMIN_ACCESS_TOKEN ?? ""

/** Token de la API de conversiones de Meta, para el Purchase del servidor. SECRETO. */
export const META_CAPI_TOKEN = process.env.META_CAPI_TOKEN ?? ""

/** Píxel de Meta. Público por diseño: ya va en el <head> del sitio. */
export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "1797797374966698"

/** Tabla de DynamoDB con los intentos de pago y el candado de idempotencia. */
export const TABLA_PAGOS = process.env.MP_TABLA ?? "botasleon-pagos-mercadopago"

/** Región de AWS donde vive la tabla. */
export const AWS_REGION = process.env.MP_AWS_REGION ?? process.env.NEXT_PUBLIC_AWS_REGION ?? "us-east-2"

/**
 * ¿Hay con qué cobrar Y con qué crear el pedido?
 *
 * Las DOS cosas, no una: una preferencia que cobra y luego no puede crear el
 * pedido deja al cliente pagado y sin botas, que es el peor de los dos
 * fallos. Mejor no cobrar.
 */
export const MP_CONFIGURADO = Boolean(MP_ACCESS_TOKEN && MP_WEBHOOK_SECRET && SHOPIFY_ADMIN_TOKEN)

/**
 * EL INTERRUPTOR. Enciende el botón de Mercado Pago y, a la vez, esconde el
 * del checkout de Shopify — solo en México y solo si hay con qué cobrar.
 */
export const MP_ACTIVO = isMX && MP_CONFIGURADO

/** Máximo de mensualidades sin intereses que ofrece la preferencia. */
export const MP_MAX_MENSUALIDADES = 3

/** Moneda. Mercado Pago México cobra en pesos y solo en pesos. */
export const MP_MONEDA = "MXN"

/** Etiqueta que lleva todo pedido nacido aquí, para distinguirlo en Shopify. */
export const ETIQUETA_PEDIDO = "mercadopago-web"

/**
 * Etiqueta de aviso: el pago entró pero la variante ya no tenía existencia.
 * Por encargo del dueño el pedido SE CREA IGUAL —el par se le pide al taller
 * cuando entra el pedido, no se aparta inventario— y queda marcado para que
 * alguien lo mire.
 */
export const ETIQUETA_SIN_EXISTENCIA = "revisar-existencia"
