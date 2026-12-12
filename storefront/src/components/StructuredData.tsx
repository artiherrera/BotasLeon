import { SITE_URL, SITE_NAME, SITE_DESCRIPTION, absoluteUrl } from "@/lib/seo"
import { getSameAsUrls } from "@/lib/social"
import type { Product } from "@/lib/shopify/types"

/**
 * Componentes que emiten JSON-LD Schema.org para rich snippets en Google.
 *
 * El JSON va dentro de un <script type="application/ld+json"> que
 * Google parsea para mostrar precio, rating, breadcrumbs, etc. en
 * los resultados de búsqueda.
 *
 * Cada componente es un Server Component plano que renderiza un script.
 */

function JsonLd({ data }: { data: object }) {
  // Escapamos "<" a <: JSON.stringify no lo escapa, así un título de
  // producto con "</script>" rompería el bloque JSON-LD (XSS almacenado).
  const json = JSON.stringify(data).replace(/</g, "\\u003c")
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  )
}

// === Organization — emitir en layout.tsx (todas las páginas) ===
export function OrganizationJsonLd() {
  // sameAs: ayuda a Google conectar la marca con sus perfiles oficiales
  // en el Knowledge Graph. Solo emitir el campo si hay al menos un link
  // activo — un array vacío es válido pero genera ruido en validadores.
  const sameAs = getSameAsUrls()

  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Organization",
        name: SITE_NAME,
        url: SITE_URL,
        logo: absoluteUrl("/logo_botasleon.png"),
        description: SITE_DESCRIPTION,
        ...(sameAs.length > 0 && { sameAs }),
        address: {
          "@type": "PostalAddress",
          addressLocality: "León",
          addressRegion: "Guanajuato",
          addressCountry: "MX",
        },
        contactPoint: {
          "@type": "ContactPoint",
          email: "contacto@botasleon.com",
          contactType: "Customer service",
          areaServed: ["US"],
          availableLanguage: ["Spanish", "English"],
        },
      }}
    />
  )
}

// === WebSite con search action — emitir en layout (habilita el sitelinks
// search box de Google) ===
export function WebsiteJsonLd() {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: SITE_NAME,
        url: SITE_URL,
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${SITE_URL}/en/search?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      }}
    />
  )
}

// === Product — emitir en /products/[handle]/page.tsx ===
export function ProductJsonLd({
  product,
  lang = "es",
}: {
  product: Product
  lang?: string
}) {
  const images = product.images.length > 0
    ? product.images.map((i) => i.url)
    : product.featuredImage
      ? [product.featuredImage.url]
      : []

  // aggregateRating activa rich snippets (estrellitas en SERPs Google).
  // Solo se emite si Judge.me ya escribió los metafields — si no, Google
  // recibe schema válido sin rating (mejor que rating fake). reviewCount
  // es required por schema, así que omitimos todo el bloque si falta.
  const rating = product.judgemeRating
  const reviewCount = product.judgemeReviewCount
  const aggregateRating =
    typeof rating === "number" && rating > 0 && typeof reviewCount === "number" && reviewCount > 0
      ? {
          "@type": "AggregateRating",
          ratingValue: rating,
          reviewCount,
          bestRating: 5,
          worstRating: 1,
        }
      : undefined

  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.title,
        description: product.description || product.title,
        image: images,
        sku: product.id,
        brand: product.vendor
          ? { "@type": "Brand", name: product.vendor }
          : undefined,
        aggregateRating,
        /**
         * EL PRECIO QUE SE PUBLICA ES SIEMPRE EL DE LISTA.
         *
         * ⚠️ ESTA REGLA SE HA DADO LA VUELTA DOS VECES. Que quede escrito, con
         * el argumento de cada lado, porque el siguiente que la toque va a
         * tener que elegir otra vez:
         *
         *   · Hasta el 2026-11-10 se publicaba la LISTA. El dueño lo cambió al
         *     precio con descuento, con razón: Google compara el precio del
         *     JSON-LD con el de la página y marca discrepancia si no
         *     coinciden. Con el tachado a la vista, publicar la lista era
         *     pedir ese aviso. Se añadió `priceValidUntil` para que Google
         *     supiera hasta cuándo valía.
         *   · El 2026-12-12, con las ofertas de la semana, el dueño pidió
         *     volver a la LISTA ("JSON-LD, sitemap y feeds siguen con el
         *     precio de lista"), y es lo que está puesto aquí.
         *
         * LO QUE CUESTA, DICHO SIN ADORNOS: Google Search Console puede volver
         * a marcar discrepancia de precio en los productos rebajados mientras
         * dure una campaña, porque el dato dirá $5,299 y la página $3,709.30.
         * Lo que se gana a cambio es que el dato NUNCA puede quedarse
         * anunciando un precio rebajado que ya expiró — y eso aquí no es
         * teórico: Amplify no regenera entre despliegues, así que un
         * `priceValidUntil` vencido sobrevive al cierre de la campaña igual
         * que los tachados (ver la nota de la ventana en ofertas/config.ts).
         *
         * EL SITEMAP NO LLEVA PRECIOS (comprobado: `generate-sitemap.mjs` no
         * menciona ninguno) y el catálogo de Meta/Google lo sirve Shopify, no
         * este repo: los dos cumplen el encargo sin tocar nada.
         */
        offers: {
          "@type": "AggregateOffer",
          priceCurrency: product.priceRange.minVariantPrice.currencyCode,
          lowPrice: product.priceRange.minVariantPrice.amount,
          highPrice: product.priceRange.maxVariantPrice.amount,
          offerCount: product.variants?.length ?? 1,
          availability: product.availableForSale
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock",
          url: absoluteUrl(`/${lang}/products/${product.handle}`),
          shippingDetails: {
            // SIN `shippingRate`: declarar 0 le prometía envío gratis a Google
            // (y a Merchant Center, que lo trata como dato de la oferta). El
            // costo real lo calcula el checkout / la configuración de Shopify.
            "@type": "OfferShippingDetails",
            shippingDestination: {
              "@type": "DefinedRegion",
              addressCountry: "US",
            },
            deliveryTime: {
              "@type": "ShippingDeliveryTime",
              handlingTime: {
                "@type": "QuantitativeValue",
                minValue: 0,
                maxValue: 1,
                unitCode: "DAY",
              },
              transitTime: {
                "@type": "QuantitativeValue",
                minValue: 3,
                maxValue: 5,
                unitCode: "DAY",
              },
            },
          },
          hasMerchantReturnPolicy: {
            "@type": "MerchantReturnPolicy",
            applicableCountry: "US",
            returnPolicyCategory:
              "https://schema.org/MerchantReturnFiniteReturnWindow",
            merchantReturnDays: 30,
            // SIN `returnFees`: declarar devolución gratis contradecía la política
            // publicada en /devoluciones (cambios solo por defecto de fábrica), y
            // Merchant Center castiga esa discrepancia.
            returnMethod: "https://schema.org/ReturnByMail",
          },
        },
      }}
    />
  )
}

// === Breadcrumb — emitir en PDP y otras páginas internas ===
export function BreadcrumbJsonLd({
  items,
}: {
  items: Array<{ name: string; url: string }>
}) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items.map((item, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: item.name,
          item: absoluteUrl(item.url),
        })),
      }}
    />
  )
}

// === FAQPage — emitir en home (donde renderiza FAQAccordion). Activa el
// rich result de preguntas frecuentes expandibles en SERPs de Google. ===
export function FAQJsonLd({
  items,
}: {
  items: Array<{ question: string; answer: string }>
}) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: items.map((q) => ({
          "@type": "Question",
          name: q.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: q.answer,
          },
        })),
      }}
    />
  )
}
