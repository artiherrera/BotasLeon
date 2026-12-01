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
    // prefijo (/combos, /buen-fin) se resuelve ANTES que el proxy, así que el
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
      // Y /combos → /products. La página se quitó el 2026-12-01 por encargo
      // del dueño. La promoción que anunciaba —el cinto a mitad llevando
      // botas— NO se fue: sigue dentro de cada ficha de bota, así que quien
      // llegue por un enlace viejo tiene que acabar en las botas, no en un
      // 404 ni en los cinturones. Permanente, como la de arriba.
      ...["es", "en"].map((l) => ({
        source: `/${l}/combos`,
        destination: `/${l}/products`,
        permanent: true,
      })),
      { source: "/combos", destination: `/${inicial}/products`, permanent: true },
    ];
  },
  // Sin redirect /ninos → /nino: la sección Niños no existe (páginas sin
  // publicar), así que redirigir ahí solo mandaba a un 404.
};

export default nextConfig;
