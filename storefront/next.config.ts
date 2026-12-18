import type { NextConfig } from "next";
import { redireccionesShopify } from "./src/lib/redirecciones-shopify";

// CSP en Report-Only: NO bloquea, solo reporta violaciones a la consola del
// navegador para poder afinarla antes de hacerla obligatoria. Cubre las
// fuentes conocidas (Shopify, Klaviyo, GA + scripts/estilos inline de Next).
// 'unsafe-inline' es pragmático de inicio; el siguiente paso es migrar a
// nonces y pasar a `Content-Security-Policy` a secas.
const CSP_REPORT_ONLY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://static.klaviyo.com https://www.googletagmanager.com https://*.google-analytics.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://cdn.shopify.com https://*.klaviyo.com https://*.google-analytics.com https://*.googletagmanager.com https://res.cloudinary.com https://review-images.judgeme.com",
  "font-src 'self' data:",
  "connect-src 'self' https://*.myshopify.com https://a.klaviyo.com https://*.klaviyo.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://api.cloudinary.com https://judge.me https://api.judge.me",
  "frame-src https://*.klaviyo.com https://www.google.com https://maps.google.com",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const SECURITY_HEADERS = [
  // Fuerza HTTPS. Sin `preload` de inicio (es difícil de revertir); añadir
  // `; preload` cuando todos los subdominios estén confirmados en HTTPS.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" }, // anti-clickjacking (+ frame-ancestors)
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Content-Security-Policy-Report-Only", value: CSP_REPORT_ONLY },
];

const nextConfig: NextConfig = {
  /**
   * LAS VARIABLES DEL SERVIDOR SE HORNEAN EN EL BUILD, Y NO ES PEREZA.
   *
   * Medido en produccion el 2026-12-18: las variables de entorno de Amplify
   * —incluso las que estan puestas a nivel de app, como SHOPIFY_STORE_DOMAIN—
   * **no llegan al Lambda del SSR**. Existen al compilar y desaparecen
   * despues. La primera pagina dinamica que desplegamos reventó con
   * "Missing env: SHOPIFY_STORE_DOMAIN", y el webhook de Mercado Pago habria
   * hecho lo mismo en silencio: pagos cobrados y ningun pedido creado.
   *
   * Con `env`, Next sustituye cada `process.env.X` por su valor al compilar,
   * asi que el codigo del servidor lo lleva dentro y no depende del entorno
   * del Lambda.
   *
   * ¿SE FILTRA ALGUN SECRETO AL NAVEGADOR? No. La sustitucion solo ocurre
   * donde el codigo escribe `process.env.X`, y eso solo pasa en modulos de
   * servidor; los paquetes del navegador no los mencionan. Ademas
   * lib/mercadopago/config.ts lleva `server-only`, que hace FALLAR el build
   * si algun dia un componente de cliente lo importa por error.
   *
   * CONSECUENCIA QUE HAY QUE SABER: rotar un secreto exige REDESPLEGAR. En
   * este proyecto eso ya era cierto para todo lo demas.
   */
  env: {
    SHOPIFY_STORE_DOMAIN: process.env.SHOPIFY_STORE_DOMAIN ?? "",
    SHOPIFY_STOREFRONT_ACCESS_TOKEN: process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN ?? "",
    SHOPIFY_API_VERSION: process.env.SHOPIFY_API_VERSION ?? "2025-01",
    SHOPIFY_ADMIN_API_VERSION: process.env.SHOPIFY_ADMIN_API_VERSION ?? "2025-01",
    SHOPIFY_CLIENT_ID: process.env.SHOPIFY_CLIENT_ID ?? "",
    SHOPIFY_CLIENT_SECRET: process.env.SHOPIFY_CLIENT_SECRET ?? "",
    MP_ACCESS_TOKEN: process.env.MP_ACCESS_TOKEN ?? "",
    MP_WEBHOOK_SECRET: process.env.MP_WEBHOOK_SECRET ?? "",
    MP_ENTORNO: process.env.MP_ENTORNO ?? "prueba",
    MP_ESCONDER_SHOPIFY: process.env.MP_ESCONDER_SHOPIFY ?? "false",
    MP_TABLA: process.env.MP_TABLA ?? "botasleon-pagos-mercadopago",
    MP_AWS_REGION: process.env.MP_AWS_REGION ?? "us-east-2",
    META_CAPI_TOKEN: process.env.META_CAPI_TOKEN ?? "",
  },
  /**
   * Carpeta de salida del build. Por defecto `.next`, como siempre.
   *
   * Se puede cambiar con NEXT_DIST_DIR para tener DOS builds a la vez en la
   * misma copia del repo — que es lo que hace falta para revisar el sitio en
   * dólares y el de pesos uno al lado del otro, sin recompilar entre uno y
   * otro. Amplify no la define, así que en producción no cambia nada.
   */
  distDir: process.env.NEXT_DIST_DIR || ".next",
  /**
   * Qué NO arrastrar al paquete del servidor.
   *
   * opengraph-image.tsx lee un archivo de /public con `readFile(join(cwd,
   * "public", nombre))`. Como el nombre es una variable, el trazador de Next
   * no puede saber cuál y mete /public ENTERO en el bundle de cómputo: los dos
   * PDF del catálogo, el sample y las 240 páginas webp — 31 MB que ya viajan
   * como estáticos y que el servidor jamás abre. Amplify corta el despliegue
   * en 220 MB y el 16/09/2026 el build de `main` se pasó por 780 KB: una bota
   * nueva. El único archivo de /public que el servidor necesita es el logo del
   * OG, y ese queda dentro.
   */
  outputFileTracingExcludes: {
    "*": ["./public/catalogo/**", "./public/*.pdf"],
  },
  // Habilita app/global-not-found.tsx — el 404 con marca para URLs que no hacen
  // match con ninguna ruta. Sin esto, Next sirve su 404 interno (página blanca).
  experimental: {
    globalNotFound: true,
  },
  images: {
    remotePatterns: [
      // Shopify CDN — productos, metaobjects (hero slides), cualquier asset
      // de la tienda. Path liberal porque la URL varía según store ID.
      { protocol: "https", hostname: "cdn.shopify.com" },
    ],
  },
  // NOTA: Amplify sirve este app como Next SSR/ISR, así que headers() aplica.
  // Si en producción no aparecen, replicarlos como customHeaders en Amplify.
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  // Links viejos de productos (fichas que se juntaron por color, handles que
  // cambiaron) → su ficha nueva. Ver src/lib/redirecciones-shopify.ts.
  //
  // Y /buen-fin → /ofertas. La página se llamó así durante la campaña de
  // noviembre de 2026 y esa dirección sigue viva en los anuncios de Meta, en
  // los correos de Klaviyo y en lo que la gente compartió esa semana: dejarla
  // en 404 sería tirar ese tráfico a la basura. Permanente (308) porque el
  // cambio lo es, que es además lo que hace a Google traspasar el valor del
  // enlace en vez de indexar dos direcciones.
  async redirects() {
    // EL IDIOMA DE LA VERSIÓN SIN PREFIJO LO PONE EL MERCADO. Una regla sin
    // prefijo (/buen-fin) se resuelve ANTES que el proxy, así que el
    // idioma no se negocia: va escrito aquí. Estaba fijo en "es", y en la
    // tienda en dólares —donde el idioma por defecto es el inglés, ver
    // lib/i18n/config.ts— eso dejaba a un comprador de Texas en el catálogo
    // en español. Mismo criterio que el resto del sitio: lo decide el
    // MERCADO del build, nunca el idioma del que escribe la regla.
    const inicial = process.env.NEXT_PUBLIC_MARKET === "MX" ? "es" : "en";
    return [
      ...(await redireccionesShopify(["es", "en"])),
      ...["es", "en"].map((l) => ({
        source: `/${l}/buen-fin`,
        destination: `/${l}/ofertas`,
        permanent: true,
      })),
      { source: "/buen-fin", destination: `/${inicial}/ofertas`, permanent: true },
      /**
       * LAS MARCAS DEJAN DE ENSEÑARSE (2026-12-10, encargo del dueño): ya no
       * hay /marcas ni las dieciséis /marcas/<casa>. Eran diecisiete
       * direcciones indexadas por Google y enlazadas desde el menú, la
       * portada y cada ficha durante meses; dejarlas en 404 tiraría ese
       * tráfico a la basura. Van al catálogo, que es lo que el visitante
       * venía a ver. Permanente, como /buen-fin.
       *
       * El comodín cubre las dieciséis casas sin listarlas: el día que el
       * dueño dé de alta una marca nueva en Shopify, su dirección tampoco
       * existirá, y esta regla la atiende igual.
       */
      ...["es", "en"].flatMap((l) => [
        { source: `/${l}/marcas`, destination: `/${l}/products`, permanent: true },
        { source: `/${l}/marcas/:casa`, destination: `/${l}/products`, permanent: true },
      ]),
      { source: "/marcas", destination: `/${inicial}/products`, permanent: true },
      { source: "/marcas/:casa", destination: `/${inicial}/products`, permanent: true },
      // AQUÍ VIVIÓ /combos → /products, del 2026-12-01 al 2026-12-07. Se va
      // porque /combos vuelve a ser una página de verdad —ahora con quince
      // productos propios— y una regla de redirección la taparía: las reglas
      // de next.config se resuelven ANTES que el router, así que la sección
      // nueva nunca se habría llegado a pintar.
      //
      // DEUDA QUE NO SE PUEDE PAGAR DESDE AQUÍ: ese 308 era permanente y los
      // navegadores lo cachean sin fecha de caducidad. Quien abrió /combos en
      // esos seis días seguirá yendo a /products hasta que su navegador suelte
      // la caché, y ninguna regla nueva lo despierta antes. El daño es chico
      // —en esos días el sitio no enlazaba /combos desde ninguna página; solo
      // podía llegarse por un anuncio o un correo viejo— y la alternativa,
      // dejar el 308 vivo, sería no tener sección.
    ];
  },
  // Sin redirect /ninos → /nino: la sección Niños no existe (páginas sin
  // publicar), así que redirigir ahí solo mandaba a un 404.
};

export default nextConfig;
