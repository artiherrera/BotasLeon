import type { Locale } from "./config"
import { PLAZO_ENTREGA, PLAZO_ENTREGA_CORTO } from "@/lib/entrega"

/**
 * Diccionario de la interfaz (ES/EN). Una entrada por cadena visible del "chrome"
 * del sitio (menús, botones, footer, textos de confianza...). Los NOMBRES de las
 * botas NO viven aquí — son modelos/marca y no se traducen; sus descripciones se
 * manejan en Shopify (Translate & Adapt) en la Fase 2.
 *
 * Convención de llaves: namespace por punto (nav.*, footer.*, a11y.*). Para
 * agregar una cadena nueva: añade su llave aquí con {es, en} y úsala con t("llave").
 */
type Entry = Record<Locale, string>

export const DICTIONARY: Record<string, Entry> = {
  // ── Recuperadas del barrido i18n (se perdieron en edición paralela) ──
  "pay.aceptamos": { es: "Aceptamos", en: "We accept" },
  /* ── Pago por Mercado Pago (solo México) ──────────────────────────── */
  "mp.boton": { es: "Pagar con Mercado Pago", en: "Pay with Mercado Pago" },
  // Mismo botón, en la barra flotante del carrito, donde compite con "Ver
  // carrito" y con el total: la frase entera no cabe en 390px.
  "mp.botonCorto": { es: "Mercado Pago", en: "Mercado Pago" },
  "mp.pagoSeguro": { es: "Pago seguro", en: "Secure payment" },
  "mp.pieCobro": { es: "El cobro lo hace Mercado Pago.", en: "Mercado Pago handles the charge." },
  "mp.dudas": { es: "¿Dudas? WhatsApp", en: "Questions? WhatsApp" },
  "mp.revisaPedido": { es: "Revisa tu pedido", en: "Review your order" },
  "mp.protegido": { es: "Conexión cifrada. No guardamos datos de tu tarjeta en este sitio.", en: "Encrypted connection. We never store your card details on this site." },
  "mp.yTeLlevamos": { es: "Te llevamos a Mercado Pago para cobrar.", en: "We take you to Mercado Pago to complete the charge." },
  "mp.editarCarrito": { es: "Cambiar el pedido", en: "Edit order" },
  "mp.datosTitulo": { es: "¿A dónde te la mandamos?", en: "Where do we ship it?" },
  "mp.resumen": { es: "Tu pedido", en: "Your order" },
  "mp.tusDatos": { es: "Tus datos", en: "Your details" },
  "mp.aDonde": { es: "A dónde lo enviamos", en: "Shipping address" },
  "mp.talla": { es: "Talla", en: "Size" },
  "mp.envio": { es: "Envío", en: "Shipping" },
  "mp.descuento": { es: "Descuento", en: "Discount" },
  "mp.gratis": { es: "Gratis", en: "Free" },
  "mp.total": { es: "Total", en: "Total" },
  "mp.ivaIncluido": { es: "IVA incluido", en: "Tax included" },
  "mp.paso": { es: "Paso 1 de 2", en: "Step 1 of 2" },
  "mp.pasoNota": { es: "Después eliges cómo pagar.", en: "You choose how to pay next." },
  "mp.datosBajada": { es: "Te faltan unos datos y pasas a pagar. El envío es gratis a toda la República.", en: "A few details and you are off to pay. Shipping is free anywhere in Mexico." },
  "mp.cargando": { es: "Cargando tu carrito…", en: "Loading your cart…" },
  "mp.carritoVacio": { es: "Tu carrito está vacío.", en: "Your cart is empty." },
  "mp.vacioTexto": { es: "Elige tu bota y tu talla, y vuelve aquí para pagar. Te lo guardamos.", en: "Pick your boots and your size, then come back here to pay. We will keep it for you." },
  "mp.cargandoTexto": { es: "Un momento, estamos trayendo lo que llevas.", en: "One moment, we are fetching what you have." },
  "mp.totalAPagar": { es: "Total a pagar:", en: "Total to pay:" },
  "mp.envioGratis": { es: "Envío gratis a toda la República. El IVA ya va incluido.", en: "Free shipping anywhere in Mexico. Tax included." },
  "mp.nombre": { es: "Nombre", en: "First name" },
  "mp.apellido": { es: "Apellido", en: "Last name" },
  "mp.correo": { es: "Correo", en: "Email" },
  "mp.telefono": { es: "Teléfono (10 dígitos)", en: "Phone (10 digits)" },
  "mp.calle": { es: "Calle y número", en: "Street and number" },
  "mp.colonia": { es: "Colonia", en: "Neighborhood" },
  "mp.cp": { es: "Código postal", en: "Postal code" },
  "mp.ciudad": { es: "Ciudad", en: "City" },
  "mp.estado": { es: "Estado", en: "State" },
  "mp.eligeEstado": { es: "Elige tu estado", en: "Choose your state" },
  "mp.irAPagar": { es: "Continuar al pago", en: "Continue to payment" },
  "mp.yendo": { es: "Llevándote a pagar…", en: "Taking you to payment…" },
  "mp.seguro": { es: "El cobro lo hace Mercado Pago. Aquí no guardamos datos de tu tarjeta.", en: "Mercado Pago handles the charge. We never store your card details." },
  "mp.faltaNombre": { es: "Escribe tu nombre.", en: "Enter your first name." },
  "mp.faltaApellido": { es: "Escribe tu apellido.", en: "Enter your last name." },
  "mp.correoMal": { es: "Revisa el correo.", en: "Check the email address." },
  "mp.telefonoMal": { es: "El teléfono lleva 10 dígitos.", en: "The phone number needs 10 digits." },
  "mp.faltaCalle": { es: "Escribe calle y número.", en: "Enter street and number." },
  "mp.faltaColonia": { es: "Escribe la colonia.", en: "Enter the neighborhood." },
  "mp.cpMal": { es: "El código postal lleva 5 dígitos.", en: "The postal code needs 5 digits." },
  "mp.faltaCiudad": { es: "Escribe la ciudad.", en: "Enter the city." },
  "mp.faltaEstado": { es: "Elige tu estado.", en: "Choose your state." },
  "mp.falloGenerico": { es: "No pudimos iniciar el pago. Inténtalo otra vez o escríbenos por WhatsApp.", en: "We could not start the payment. Try again or message us on WhatsApp." },
  "mp.exitoTitulo": { es: "¡Listo, tu pago entró!", en: "Payment received." },
  "mp.exitoTexto": { es: "Te mandamos la confirmación por correo. Tu par se prepara en el taller y te avisamos en cuanto salga.", en: "We sent you an email confirmation. Your pair goes into production and we will let you know when it ships." },
  "mp.pendienteTitulo": { es: "Falta que se acredite tu pago", en: "Your payment is still pending" },
  "mp.pendienteTexto": { es: "Si pagaste en OXXO o por transferencia, puede tardar hasta tres días hábiles. En cuanto Mercado Pago nos avise, preparamos tu par y te escribimos.", en: "If you paid at OXXO or by bank transfer, it can take up to three business days. As soon as Mercado Pago confirms, we start your pair and write to you." },
  "mp.falloTitulo": { es: "El pago no se completó", en: "The payment did not go through" },
  "mp.falloTexto": { es: "No se te cobró nada. Puedes intentarlo con otro medio de pago, o escríbenos por WhatsApp y lo resolvemos.", en: "You were not charged. You can try another payment method, or message us on WhatsApp and we will sort it out." },
  "mp.volverTienda": { es: "Seguir viendo botas", en: "Keep browsing boots" },
  "mp.volverCarrito": { es: "Volver al carrito", en: "Back to the cart" },
  /**
   * LA LÍNEA DE MEDIOS DE PAGO, UNA POR MERCADO Y TRADUCIDA A LOS DOS IDIOMAS.
   *
   * El mercado elige la CLAVE y el idioma elige la traducción: son dos ejes
   * distintos. botasleon.mx se lee también en inglés, y botasleon.com también
   * en español —la diáspora—, así que una sola cadena por idioma mezclaría
   * las dos tiendas y acabaría ofreciendo OXXO a quien paga en dólares.
   */
  "pay.lineaMx": {
    es: "Paga con tarjeta de crédito o débito, OXXO, transferencia o saldo de Mercado Pago",
    en: "Pay with credit or debit card, OXXO, bank transfer or your Mercado Pago balance",
  },
  /**
   * SIN SHOP PAY, Y NO ES UN OLVIDO.
   *
   * El encargo pedía "Pay with card, Apple Pay, Shop Pay or PayPal". Medido el
   * 2026-12-18 entrando a la pantalla de pago de verdad en LOS DOS mercados:
   * Shop Pay no aparece en ninguno, y Shopify añade por su cuenta
   * `skip_shop_pay=true` a la URL del checkout —tanto en MXN como en USD—. El
   * bloque "Pago exprés" sale vacío.
   *
   * Anunciar un medio que la caja no ofrece es lo mismo que anunciar un
   * descuento muerto: el cliente se entera al final. Cuando Shop Pay aparezca
   * de verdad, se vuelve a meter en esta línea y ya.
   *
   * (La medición es en Chromium. Apple Pay tampoco pinta su botón exprés ahí
   * porque eso pide Safari, pero Apple Pay SÍ figura en la lista de medios de
   * la pantalla de pago; Shop Pay no figura en ninguna de las dos.)
   */
  "pay.lineaUs": {
    es: "Paga con tarjeta, Apple Pay o PayPal",
    en: "Pay with card, Apple Pay or PayPal",
  },
  "pay.methodsLabel": { es: "Métodos de pago aceptados", en: "Accepted payment methods" },
  "pay.secureNote": { es: "Pago 100% seguro · Procesado por Shopify", en: "100% secure checkout · Processed by Shopify" },
  "pdp.actionsLabel": { es: "Acciones del producto", en: "Product actions" },
  "pdp.add": { es: "Agregar", en: "Add" },
  "pdp.addToCart": { es: "Agregar al carrito", en: "Add to cart" },
  "pdp.adding": { es: "Agregando…", en: "Adding…" },
  // "Comprar ahora" — checkout directo, tipo Amazon. Ver CartProvider.buyNow.
  "pdp.buyNow": { es: "Comprar ahora", en: "Buy now" },
  "pdp.buying": { es: "Llevándote al pago…", en: "Taking you to checkout…" },
  // Confirmación instantánea en el botón, antes de que Shopify conteste.
  "pdp.added": { es: "✓ Agregado", en: "✓ Added" },
  // Cajón: franja que dice que funcionó, y una salida que no sea la X.
  "cart.addedBanner": { es: "Listo, ya está en tu carrito:", en: "Done, it's in your cart:" },
  "cart.keepShopping": { es: "Seguir comprando", en: "Keep shopping" },
  "pdp.available": { es: "Disponible", en: "In stock" },
  "pdp.chooseSize": { es: "Elige talla", en: "Choose size" },
  // Rótulo corto para la barra pegajosa del móvil: junto a la foto, el
  // nombre y el precio, "Agregar al carrito" deja al nombre en 120px.
  "pdp.agregarCorto": { es: "Agregar", en: "Add" },
  "pdp.comboUnavailable": { es: "Combinación no disponible", en: "Combination unavailable" },
  "pdp.selectSize": { es: "Selecciona tu talla", en: "Select your size" },
  "pdp.shippingNote": { es: "Envío a todo Estados Unidos", en: "Ships anywhere in the USA" },
  // Variante de México (se elige con isMX en el componente). Estos textos se
  // escribieron cuando solo existía el sitio en dólares y quedaron fijos al
  // pasar a dos mercados: la ficha de botasleon.mx prometía envío a EE.UU.
  "pdp.shippingNoteMx": { es: "Envío gratis a toda la República", en: "Free shipping across Mexico" },
  "pdp.sizeError": { es: "Por favor selecciona tu talla.", en: "Please select your size." },
  "pdp.unavailable": { es: "No disponible", en: "Unavailable" },
  "recent.eyebrow": { es: "Visto recientemente", en: "Recently viewed" },
  "recent.title": { es: "Sigue donde te quedaste", en: "Pick up where you left off" },
  "trust.exchange30": { es: "Garantía 15 días", en: "15-day warranty" },

  // El plazo exacto NO se repite aquí: vive solo en /devoluciones, para que no
  // haya dos números que puedan quedar desfasados.

  // Meses sin intereses — solo México (ver lib/msi.ts). El NÚMERO de meses no
  // vive aquí sino en MESES_MSI, para no tener dos cifras que puedan
  // desfasarse de lo que el checkout cobra de verdad.
  "msi.of": { es: "meses sin intereses de", en: "interest-free payments of" },
  // Los MSI los pone el BANCO emisor, no la tienda, y no todas las tarjetas
  // entran. Sin esta condición estaríamos prometiendo algo que no depende de
  // nosotros. Ver NotaMsiCarrito.tsx.
  "msi.participantes": {
    es: "con tarjetas participantes",
    en: "with participating cards",
  },
  "trust.leather100": { es: "Cuero 100%", en: "100% leather" },
  "trust.madeInLeon": { es: "Hecho en León", en: "Made in León" },
  "trust.securePayment": { es: "Pago seguro", en: "Secure payment" },
  "trust.workshop": { es: "Taller", en: "Made by" },

  // ── Secciones server (CategoryShowcase / BrandGrid / RelatedProducts) ──
  "category.shopBy": { es: "Compra por categoría", en: "Shop by category" },
  "category.findYourPair": { es: "Encuentra tu par", en: "Find your pair" },
  "brand.eyebrow": { es: "Marcas que comercializamos", en: "Brands we carry" },
  "brand.headline": {
    es: "Las mejores casas de León,\nbajo un mismo techo.",
    en: "The finest houses of León,\nunder one roof.",
  },
  "brand.subtitle": {
    es: "Trabajamos directamente con los talleres más respetados de la capital mundial del cuero. Cada marca pasa nuestro filtro.",
    en: "We work directly with the most respected workshops in the world capital of leather. Every brand meets our standard.",
  },
  "related.eyebrow": { es: "Te puede interesar", en: "You may also like" },
  "related.moreBoots": { es: "Más botas", en: "More boots" },
  "related.moreAccessories": { es: "Más accesorios", en: "More accessories" },
  "related.alsoLike": { es: "También te puede gustar", en: "You might also like" },
  "accessories.eyebrow": { es: "Accesorios", en: "Accessories" },
  "accessories.title": { es: "Para complementar tu vestir", en: "To complete your look" },
  "accessories.viewAll": { es: "Ver todos", en: "View all" },
  "accessories.viewAllLong": { es: "Ver todos los accesorios", en: "View all accessories" },

  // ── Páginas de contenido / ayuda (encabezados) ──────────────────────
  "page.envios.eyebrow": { es: "Información", en: "Information" },
  "page.envios.title": { es: "Envíos", en: "Shipping" },
  "page.envios.intro": { es: "Cómo llegan tus botas a tu puerta, con qué tiempos y costos.", en: "How your boots reach your door — delivery times and shipping details." },
  "page.devoluciones.eyebrow": { es: "Información", en: "Information" },
  "page.devoluciones.title": { es: "Cambios, devoluciones y garantías", en: "Exchanges & returns" },
  "page.devoluciones.intro": { es: "Política de envíos, cambios, devoluciones y garantías de Botas León.", en: "Our size-exchange and return policy, step by step." },
  "page.guiaTallas.eyebrow": { es: "Información", en: "Information" },
  "page.guiaTallas.title": { es: "Guía de tallas", en: "Size Guide" },
  "page.guiaTallas.intro": { es: "Cómo encontrar tu talla exacta en cualquiera de las escalas que manejamos.", en: "How to find your exact size in any of the scales we use." },
  "page.nosotros.eyebrow": { es: "Empresa", en: "Company" },
  "page.nosotros.title": { es: "Nosotros", en: "About us" },
  "page.nosotros.intro": { es: "Curamos las mejores botas hechas en León para llevarlas directo a tu puerta.", en: "We curate the finest boots made in León and bring them straight to your door." },
  "page.contacto.eyebrow": { es: "Información", en: "Information" },
  "page.contacto.title": { es: "Contacto", en: "Contact" },
  "page.contacto.intro": { es: "Estamos para resolver dudas, asesorarte en tallas o ayudarte con tu pedido.", en: "We're here to answer questions, help with sizing, or assist with your order." },
  "page.terminos.eyebrow": { es: "Legal", en: "Legal" },
  "page.terminos.title": { es: "Términos y condiciones", en: "Terms and Conditions" },
  "page.terminos.intro": { es: "Al usar BotasLeón aceptas estos términos. Última actualización: mayo 2026.", en: "By using BotasLeón you accept these terms. Last updated: May 2026." },
  "page.privacidad.eyebrow": { es: "Legal", en: "Legal" },
  "page.privacidad.title": { es: "Aviso de privacidad", en: "Privacy Notice" },
  "page.privacidad.intro": { es: "Cómo recopilamos, usamos y protegemos tus datos personales. Última actualización: mayo 2026.", en: "How we collect, use, and protect your personal data. Last updated: May 2026." },
  "page.proveedores.eyebrow": { es: "Empresa", en: "Company" },
  "page.proveedores.title": { es: "Para marcas y proveedores", en: "For brands and suppliers" },
  "page.proveedores.intro": { es: "Si tu casa de calzado quiere distribuirse en BotasLeón, esto es lo que ofrecemos y lo que pedimos.", en: "If your footwear house wants to be distributed through BotasLeón, here's what we offer and what we ask for." },
  "page.visitanos.eyebrow": { es: "Visítanos", en: "Visit Us" },
  "page.visitanos.heroTitle": { es: "Te esperamos en nuestra tienda en León", en: "Come visit us at our León store" },
  "page.visitanos.findUs": { es: "Cómo encontrarnos", en: "How to find us" },
  "page.visitanos.labelAddress": { es: "Dirección", en: "Address" },
  "page.visitanos.labelHours": { es: "Horario", en: "Hours" },
  "page.visitanos.labelContact": { es: "Contacto", en: "Contact" },
  "page.visitanos.ctaDirections": { es: "Cómo llegar", en: "Get directions" },
  "page.visitanos.ctaSchedule": { es: "Agenda tu visita", en: "Schedule your visit" },
  "page.visitanos.insideTitle": { es: "Conócenos por dentro", en: "Take a look inside" },
  "page.faq.eyebrow": { es: "Información", en: "Information" },
  "page.faq.title": { es: "Preguntas frecuentes", en: "Frequently asked questions" },
  "page.faq.intro": { es: "Lo que más nos preguntan, en un solo lugar.", en: "The questions we hear most, all in one place." },
  "faq.home.eyebrow": { es: "Antes de comprar", en: "Before you buy" },
  "faq.home.title": { es: "Preguntas frecuentes", en: "Frequently asked questions" },
  "faq.home.notFound": { es: "¿Tu duda no está aquí?", en: "Can't find your question?" },
  "faq.home.writeUs": { es: "Escríbenos", en: "Write to us" },

  // ── Navegación principal ──────────────────────────────────────────────
  "nav.men": { es: "Hombre", en: "Men" },
  "nav.women": { es: "Mujer", en: "Women" },
  "nav.accessories": { es: "Accesorios", en: "Accessories" },
  // Josepha es una CASA, no una categoría: su nombre no se traduce. La
  // descripción es la que sale bajo el enlace en los desplegables de Mujer y
  // de Marcas; dice qué hay detrás, porque el nombre solo no lo dice.
  "nav.josepha": { es: "Josepha", en: "Josepha" },
  "nav.josepha.desc": {
    es: "Tres botines de una casa de León",
    en: "Three ankle boots from a house in León",
  },
  "nav.belts": { es: "Cinturones", en: "Belts" },
  "nav.belts.desc": {
    es: "Piel de res labrada, hebilla de latón. Tallas en pulgadas.",
    en: "Tooled cowhide with brass buckle. Sizes in inches.",
  },
  "nav.cta.accessories": { es: "Ver todos los accesorios", en: "Shop all accessories" },
  // La pestaña COMBOS. "Combo" se queda igual en inglés: así lo dice el
  // nombre de los quince productos en Shopify ("Combo Petatillo Café") y
  // traducirlo a "Bundle" dejaría el menú diciendo una palabra y la ficha
  // otra. La descripción es la que sale bajo el enlace en el cajón del
  // teléfono: el nombre solo no dice que vienen dos piezas.
  "nav.combos": { es: "Combos", en: "Combos" },
  "nav.visit": { es: "Visítanos", en: "Visit Us" },
  "nav.byStyle": { es: "Por estilo", en: "By style" },

  // Estilos (sub-categorías) + su descripción corta
  "style.western": { es: "Vaqueras", en: "Cowboy" },
  "style.western.desc": { es: "Caña alta, silueta tradicional", en: "Tall shaft, traditional silhouette" },
  "style.booties": { es: "Botines", en: "Ankle boots" },
  "style.booties.desc": { es: "Caña corta, tobillera", en: "Short shaft, ankle height" },
  "style.classic": { es: "Clásicas", en: "Classic" },
  "style.classic.desc": { es: "Caña media, lisas, sin grabado", en: "Mid shaft, smooth, no tooling" },
  "style.ranch": { es: "Rancho", en: "Ranch" },
  "style.ranch.desc": { es: "Faena y campo", en: "Work & field" },
  "style.exotic": { es: "Exóticas", en: "Exotic" },
  "style.exotic.desc": { es: "Avestruz, cocodrilo, pitón", en: "Ostrich, crocodile, python" },
  "style.tall": { es: "Largas", en: "Tall" },
  "style.tall.desc": { es: "Sobre la rodilla, fashion", en: "Over-the-knee, fashion" },

  // CTAs del menú
  "nav.cta.men": { es: "Ver todas las botas de hombre", en: "Shop all men's boots" },
  "nav.cta.women": { es: "Ver todas las botas de mujer", en: "Shop all women's boots" },
  "nav.seeAll": { es: "Ver todo", en: "See all" },
  "nav.explore": { es: "Explorar", en: "Explore" },

  // Banda de propuesta de valor (menú móvil)
  "promo.shipping": { es: "Envío a todo Estados Unidos", en: "Shipping across the USA" },
  "promo.shippingMx": { es: "Envío gratis a toda la República", en: "Free shipping across Mexico" },

  // Secciones de ayuda / empresa
  "nav.help": { es: "Ayuda", en: "Help" },
  "nav.company": { es: "Empresa", en: "Company" },
  "help.sizeGuide": { es: "Guía de tallas", en: "Size guide" },
  // Chamarras: ropa, no calzado. En inglés "Jackets" — el dueño lo pidió así.
  "style.jackets": { es: "Chamarras", en: "Jackets" },
  "style.jackets.desc": {
    es: "Piel y gamuza, tallas S a XXL",
    en: "Leather and suede, sizes S to XXL",
  },
  "home.jackets.title": { es: "Chamarras para hombre", en: "Jackets for men" },
  "home.jackets.cta": { es: "Ver chamarras", en: "See jackets" },
  "help.shipping": { es: "Envíos", en: "Shipping" },
  "help.returns": { es: "Devoluciones", en: "Returns" },
  "help.faq": { es: "Preguntas frecuentes", en: "FAQ" },
  "help.contact": { es: "Contacto", en: "Contact" },
  "company.about": { es: "Nosotros", en: "About us" },
  "company.suppliers": { es: "Proveedores", en: "Suppliers" },
  "company.terms": { es: "Términos", en: "Terms" },
  "company.privacy": { es: "Privacidad", en: "Privacy" },

  // ── Hero (home) ──────────────────────────────────────────────────────
  "hero.eyebrow": {
    es: "León, Guanajuato · Desde 1950",
    en: "León, Guanajuato · Since 1950",
  },
  "hero.title": {
    es: "El western\ntambién se\nviste en la ciudad.",
    en: "The West\nalso belongs\nin the city.",
  },
  "hero.subtitle": {
    es: "Botas premium fabricadas a mano en León. Tradición artesanal mexicana con calidad de exportación. Envíos a todo Estados Unidos.",
    en: "Premium boots handcrafted in León. Mexican artisan tradition with export-grade quality. Shipped across the USA.",
  },
  "hero.ctaCollection": { es: "Ver colección", en: "Shop the collection" },
  "hero.ctaBrands": { es: "Nuestras marcas", en: "Our brands" },
  // Slides placeholder del carrusel (fallback cuando Shopify no tiene metaobjects)
  "hero.slide1.eyebrow": { es: "Colección · Otoño", en: "Collection · Fall" },
  "hero.slide1.title": { es: "Hecho en León.", en: "Made in León." },
  "hero.slide2.eyebrow": { es: "Hombre · Vaqueras", en: "Men · Cowboy" },
  "hero.slide2.title": { es: "Para décadas.", en: "For decades." },
  "hero.slide3.eyebrow": { es: "Mujer · Nueva colección", en: "Women · New collection" },
  "hero.slide3.title": { es: "Cuero auténtico.", en: "Genuine leather." },
  "hero.goToSlide": { es: "Ir al slide {n}", en: "Go to slide {n}" },
  // Botón de pausa del hero en video (HeroPortada). Solo se pinta cuando el
  // hero ES un video; con foto no existe. Va en el aria-label y en el title,
  // porque el botón es un icono sin texto.
  "hero.pausarVideo": { es: "Pausar el video", en: "Pause the video" },
  "hero.reproducirVideo": { es: "Reproducir el video", en: "Play the video" },

  // ── Plazo de entrega ─────────────────────────────────────────────────
  // UNA sola cifra para todo el sitio, definida en lib/entrega.ts y elegida
  // por mercado en el build. Aquí solo se expone para quien pinta con t();
  // quien necesita la cadena suelta (las preguntas frecuentes, las páginas de
  // contenido) importa la constante.
  "envio.plazo": PLAZO_ENTREGA,
  "envio.plazoCorto": PLAZO_ENTREGA_CORTO,
  // El renglón de la ficha y del acordeón. {plazo} lo sustituye quien pinta.
  "envio.estimada": {
    es: "Entrega estimada: {plazo}",
    en: "Estimated delivery: {plazo}",
  },

  // ── Trust badges (home) ──────────────────────────────────────────────
  "trust.curated.title": { es: "Curado y verificado", en: "Curated & verified" },
  "trust.curated.sub": {
    es: "Cada marca pasa nuestro filtro",
    en: "Every brand meets our standard",
  },
  "trust.shipping.title": { es: "Envío a Estados Unidos", en: "Ships across the USA" },
  "trust.shipping.sub": {
    es: `Entrega en ${PLAZO_ENTREGA_CORTO.es}`,
    en: `Delivery in ${PLAZO_ENTREGA_CORTO.en}`,
  },
  "trust.shipping.titleMx": { es: "Envío gratis a toda la República", en: "Free shipping across Mexico" },
  "trust.shipping.subMx": { es: "Sin monto mínimo", en: "No minimum order" },
  "trust.exchange.title": { es: "Garantía", en: "Built to last" },
  "trust.exchange.sub": {
    es: "15 días por defecto de fábrica",
    en: "Premium leather, made in León",
  },

  // ── Encabezados de categoría ─────────────────────────────────────────
  "cat.women.eyebrow": { es: "Mujer", en: "Women" },
  "cat.women.title": { es: "Botas para mujer", en: "Women's Boots" },
  "cat.women.desc": {
    es: "Vaqueras, clásicas, largas y de fashion en cuero auténtico. Tradición artesanal mexicana con silueta contemporánea.",
    en: "Cowboy, classic, tall and fashion boots in genuine leather. Mexican artisan tradition with a contemporary silhouette.",
  },
  "cat.men.eyebrow": { es: "Hombre", en: "Men" },
  "cat.men.title": { es: "Botas para hombre", en: "Men's Boots" },
  "cat.men.desc": {
    es: "Vaqueras, clásicas y botas de rancho hechas en León. Cada par seleccionado por su construcción, ajuste y durabilidad.",
    en: "Cowboy, classic and ranch boots handmade in León. Every pair chosen for its construction, fit and durability.",
  },
  "cat.kids.eyebrow": { es: "Niños", en: "Kids" },
  "cat.kids.title": { es: "Botas para niños", en: "Kids' Boots" },
  "cat.kids.desc": {
    es: "Vaqueras y clásicas miniatura, mismas marcas y misma construcción que las de adulto. Para los pies que más crecen.",
    en: "Miniature cowboy and classic boots — same brands and build as the grown-up pairs. For the feet that grow the fastest.",
  },

  // ── Home · "Lo más nuevo" (LatestByGenderTabs / LatestGenderGrid) ─────
  "latest.eyebrow": { es: "Catálogo", en: "Catalog" },
  "latest.filterAria": {
    es: "Filtrar lo más nuevo por género",
    en: "Filter new arrivals by gender",
  },
  "latest.tabMen": { es: "Lo más nuevo Hombre", en: "New Arrivals — Men" },
  "latest.tabWomen": { es: "Lo más nuevo Mujer", en: "New Arrivals — Women" },
  "latest.comingSoon": { es: "Próximamente", en: "Coming soon" },
  "latest.viewAll": { es: "Ver todo {label}", en: "Shop all {label}" },
  "latest.label.hombre": { es: "hombre", en: "men's" },
  "latest.label.mujer": { es: "mujer", en: "women's" },

  // ── Promoción del par: el segundo, a mitad (ver lib/promocion.ts) ────

  "promoPar.insignia": { es: "2º al 50%", en: "2nd at 50%" },
  "promoPar.ficha": {
    es: "Llévate dos y el segundo sale a mitad de precio. Puedes combinar modelos y colores.",
    en: "Take two and the second one is half price. Mix models and colors as you like.",
  },
  "promoPar.barra": {
    es: "El segundo botín, a mitad de precio",
    en: "Second ankle boot, half price",
  },
  "promoPar.barraCta": { es: "Verlos", en: "See them" },
  "promoPar.carritoEmpuje": {
    es: "Agrega otro y el segundo sale a mitad de precio.",
    en: "Add another one and the second is half price.",
  },
  "promoPar.carritoVerlos": { es: "Ver los botines", en: "See the boots" },
  "promoPar.carritoAhorro": { es: "Promoción aplicada", en: "Promotion applied" },

  // ── Home · "Botas Exóticas" (BotasExoticas) ──────────────────────────
  // La frase va ANTES del bloque, centrada, en cursiva y entre comillas, como
  // cita textual: así la pidió el dueño. Las comillas las pone el componente
  // («…» en español, “…” en inglés). La leyenda de abajo no repite la idea: la frase dice que
  // es única, la leyenda dice por qué.
  // En inglés el punto final va DENTRO de las comillas; en español, fuera.
  "exoticas.frase": {
    es: "No hay dos iguales. La tuya tampoco",
    en: "No two are alike. Neither is yours.",
  },
  "exoticas.titulo": { es: "Botas Exóticas", en: "Exotic Boots" },
  "exoticas.leyenda": {
    es: "Pitón, cocodrilo, avestruz y mantarraya: pieles con un dibujo que la naturaleza no repite.",
    en: "Python, crocodile, ostrich and stingray: skins with a pattern nature never repeats.",
  },

  // ── Filtros (listado) ────────────────────────────────────────────────
  "filters.title": { es: "Filtros", en: "Filters" },
  "filters.close": { es: "Cerrar filtros", en: "Close filters" },
  "filters.clear": { es: "Limpiar", en: "Clear" },
  "filters.clearAll": { es: "Limpiar todo", en: "Clear all" },
  "filters.gender": { es: "Género", en: "Gender" },
  "filters.size": { es: "Talla", en: "Size" },
  "filters.style": { es: "Estilo", en: "Style" },
  "filters.color": { es: "Color", en: "Color" },
  "filters.material": { es: "Material", en: "Material" },
  "filters.horma": { es: "Horma", en: "Toe shape" },
  "catalog.view": { es: "Ver catálogo", en: "View catalog" },
  "catalog.nav": { es: "Catálogo", en: "Catalog" },
  "filters.availability": { es: "Disponibilidad", en: "Availability" },
  "filters.inStock": { es: "Solo en stock", en: "In stock only" },
  "filters.show": { es: "Ver", en: "Show" },

  // ── Listado (toolbar / estados) ──────────────────────────────────────
  "listing.product": { es: "producto", en: "product" },
  "listing.products": { es: "productos", en: "products" },
  "listing.of": { es: "de", en: "of" },
  "listing.sort": { es: "Ordenar", en: "Sort" },
  "listing.sortBy": { es: "Ordenar productos por", en: "Sort products by" },
  "listing.noResults": { es: "Sin resultados", en: "No results" },
  "listing.noResultsDesc": {
    es: "Ningún producto coincide con los filtros aplicados.",
    en: "No products match the selected filters.",
  },
  "listing.emptyTitle": { es: "Catálogo en construcción", en: "Catalog under construction" },
  "listing.emptyDesc": {
    es: "Estamos cargando las primeras botas de los talleres de León.",
    en: "We're loading the first boots from León's workshops.",
  },
  "listing.loadMore": { es: "Cargar más productos", en: "Load more products" },
  "listing.loading": { es: "Cargando…", en: "Loading…" },
  "listing.clearToSeeMore": {
    es: "Limpia los filtros para ver más productos.",
    en: "Clear the filters to see more products.",
  },
  "sort.bestselling": { es: "Más vendidos", en: "Best selling" },
  "sort.newest": { es: "Más recientes", en: "Newest" },
  "sort.priceAsc": { es: "Precio: menor a mayor", en: "Price: low to high" },
  "sort.priceDesc": { es: "Precio: mayor a menor", en: "Price: high to low" },
  "sort.nameAz": { es: "Nombre: A → Z", en: "Name: A → Z" },

  // ── Precio ───────────────────────────────────────────────────────────
  "price.from": { es: "Desde", en: "From" },
  "price.perMonth": { es: "al mes", en: "/mo" },

  // ── Tarjeta de producto ──────────────────────────────────────────────
  "card.view": { es: "Ver", en: "View" },
  // Riel horizontal de productos (ProductRail).
  "rail.prev": { es: "Ver anteriores", en: "See previous" },
  "rail.next": { es: "Ver siguientes", en: "See next" },
  "latest.railLabel": {
    es: "Lo más nuevo en {label}",
    en: "New in {label}",
  },
  // Compra directa desde la tarjeta — la talla se elige después, en el carrito.
  "card.add": { es: "Agregar al carrito", en: "Add to cart" },
  "card.addAria": {
    es: "Agregar {title} al carrito — la talla se elige en el carrito",
    en: "Add {title} to cart — choose your size in the cart",
  },
  "card.soldOutParen": { es: "(agotado)", en: "(sold out)" },
  "card.soldOut": { es: "Agotado", en: "Sold out" },

  // ── Página de producto ───────────────────────────────────────────────
  "product.description": { es: "Descripción", en: "Description" },
  "product.type": { es: "Tipo", en: "Type" },

  // ── Reseñas (PDP) ────────────────────────────────────────────────────
  "review.heading": { es: "Reseñas", en: "Reviews" },
  // Carrusel de reseñas general del home (HomeReviewsCarousel)
  "reviews.eyebrow": { es: "RESEÑAS", en: "REVIEWS" },
  "reviews.title": {
    es: "Lo que dicen nuestros clientes",
    en: "What our customers say",
  },
  "reviews.count": { es: "{n} reseñas", en: "{n} reviews" },
  "reviews.seeBoot": { es: "Ver la bota →", en: "See the boot →" },
  "reviews.aria": { es: "Reseñas de clientes", en: "Customer reviews" },
  "reviews.prev": { es: "Reseñas anteriores", en: "Previous reviews" },
  "reviews.next": { es: "Más reseñas", en: "More reviews" },
  "review.empty": {
    es: "Aún no hay reseñas de esta bota. ¡Sé el primero en dejar la tuya!",
    en: "No reviews for this boot yet. Be the first to leave one!",
  },
  "review.verified": { es: "Compra verificada", en: "Verified purchase" },
  "review.anonymous": { es: "Cliente", en: "Customer" },
  "review.photoAlt": { es: "Foto de la reseña", en: "Review photo" },
  "review.starsAria": { es: "{n} de 5 estrellas", en: "{n} of 5 stars" },
  "review.errPhotoSize": {
    es: "cada foto debe pesar menos de 8 MB",
    en: "each photo must be under 8 MB",
  },
  "review.errUpload": {
    es: "No se pudieron subir {n} foto{s}: {err}",
    en: "Couldn't upload {n} photo{s}: {err}",
  },
  "review.errRating": {
    es: "Elige una calificación con las estrellas.",
    en: "Pick a rating with the stars.",
  },
  "review.errRequired": {
    es: "Completa tu nombre, correo y reseña.",
    en: "Fill in your name, email and review.",
  },
  "review.errWaitUpload": {
    es: "Espera a que terminen de subir las fotos.",
    en: "Wait for the photos to finish uploading.",
  },
  "review.errSubmitHttp": {
    es: "No se pudo enviar la reseña (HTTP {n}).",
    en: "Couldn't submit the review (HTTP {n}).",
  },
  "review.errNetwork": {
    es: "No se pudo enviar. Revisa tu conexión e intenta de nuevo.",
    en: "Couldn't submit. Check your connection and try again.",
  },
  "review.thanks": {
    es: "¡Gracias por tu reseña! 🎉 Se publicará en breve.",
    en: "Thanks for your review! 🎉 It'll be published shortly.",
  },
  "review.write": { es: "Escribir una reseña", en: "Write a review" },
  "review.yourRating": { es: "Tu calificación", en: "Your rating" },
  "review.starAria": { es: "{n} estrella{s}", en: "{n} star{s}" },
  "review.phName": { es: "Tu nombre", en: "Your name" },
  "review.phEmail": { es: "Tu correo (no se publica)", en: "Your email (not published)" },
  "review.phTitle": { es: "Título (opcional)", en: "Title (optional)" },
  "review.phBody": {
    es: "¿Qué te parecieron las {title}?",
    en: "What did you think of the {title}?",
  },
  "review.photoOptional": { es: "Foto (opcional)", en: "Photo (optional)" },
  "review.removePhoto": { es: "Quitar foto", en: "Remove photo" },
  "review.addPhoto": { es: "Agregar foto", en: "Add photo" },
  "review.sending": { es: "Enviando…", en: "Sending…" },
  "review.submit": { es: "Publicar reseña", en: "Post review" },
  "review.cancel": { es: "Cancelar", en: "Cancel" },
  "review.disclaimer": {
    es: "Tu correo no se publica. Tu reseña puede tardar un poco en aparecer tras revisión.",
    en: "Your email won't be published. Your review may take a little while to appear after review.",
  },


  // ── Footer ────────────────────────────────────────────────────────────
  "footer.shop": { es: "Tienda", en: "Shop" },
  "footer.blurb": {
    es: "Botas premium fabricadas en León, Guanajuato. Tradición artesanal mexicana en cada par.",
    en: "Premium boots handcrafted in León, Guanajuato. Mexican artisan tradition in every pair.",
  },
  "footer.madeIn": { es: "Hecho con orgullo en México.", en: "Proudly made in Mexico." },
  "brand.taglineShort": {
    es: "380 años de tradición · León, Gto.",
    en: "380 years of tradition · León, Gto.",
  },

  // ── Bloque de confianza "Hecho en León" (HechoEnLeonStrip) ───────────
  "trust.yearsTradition": { es: "Años de tradición", en: "Years of tradition" },
  "trust.leonDesc": {
    es: "León lleva 380 años haciendo calzado. La capital mundial del cuero.",
    en: "León has been making footwear for 380 years — the world capital of leather.",
  },
  "trust.mexicanBoots": { es: "Botas mexicanas", en: "Mexican boots" },
  "trust.mexicanBootsStat": { es: "7 de 10", en: "7 in 10" },
  "trust.mexicanBootsDesc": {
    es: "Nacen aquí. El epicentro del calzado de cuero en México.",
    en: "Born right here — the epicenter of leather footwear in Mexico.",
  },
  "trust.genuineLeather": { es: "Piel genuina", en: "Genuine leather" },
  "trust.genuineLeatherDesc": {
    es: "Cuero verificado en cada par. CITES certificado en colecciones exóticas.",
    en: "Verified leather in every pair. CITES-certified on exotic collections.",
  },
  "trust.ourStory": { es: "Conoce nuestra historia", en: "Discover our story" },

  // ── Tienda física (StoreVisitSection) ────────────────────────────────
  "store.title": { es: "Te esperamos en León", en: "Come see us in León" },
  "store.desc": {
    es: "No somos solo una tienda en línea: tenemos tienda física en León, Guanajuato. Ven a conocer y probarte tus botas en persona.",
    en: "We're not just an online store — we have a physical shop in León, Guanajuato. Come explore and try on your boots in person.",
  },
  "store.hours": {
    es: "Lunes a sábado · 10:00 – 19:00",
    en: "Monday to Saturday · 10:00 – 19:00",
  },
  "store.viewStore": { es: "Ver la tienda", en: "Visit the store" },
  "store.directions": { es: "Cómo llegar", en: "Get directions" },
  "store.mapTitle": {
    es: "Ubicación de BotasLeón en Google Maps",
    en: "BotasLeón location on Google Maps",
  },


  // ── Carrito (CartDrawer) ─────────────────────────────────────────────
  "cart.ariaLabel": { es: "Carrito de compras", en: "Shopping cart" },
  "cart.title": { es: "Tu carrito", en: "Your cart" },
  "cart.close": { es: "Cerrar carrito", en: "Close cart" },
  "cart.empty": { es: "Tu carrito está vacío", en: "Your cart is empty" },
  "cart.emptyDesc": {
    es: "Cuando agregues botas las verás aquí.",
    en: "When you add boots, they'll show up here.",
  },
  "cart.viewCatalog": { es: "Ver catálogo", en: "Shop the catalog" },

  // Mini-carrito persistente (components/MiniCarrito.tsx). "artículo" y no
  // "par": un cinturón no es un par.
  "minicart.label": { es: "Tu carrito", en: "Your cart" },
  "minicart.item": { es: "artículo", en: "item" },
  "minicart.items": { es: "artículos", en: "items" },
  "minicart.view": { es: "Ver carrito", en: "View cart" },
  "cart.decrease": { es: "Disminuir cantidad", en: "Decrease quantity" },
  "cart.increase": { es: "Aumentar cantidad", en: "Increase quantity" },
  "cart.remove": { es: "Quitar", en: "Remove" },
  "cart.promoLabel": {
    es: "¿Tienes un código de descuento?",
    en: "Have a discount code?",
  },
  // Sin código de ejemplo: sugerir uno entrena a irse a buscarlo (Baymard).
  "cart.promoPlaceholder": { es: "Tu código", en: "Your code" },
  // El campo va escondido tras este enlace: mostrarlo por defecto sube el
  // abandono — quien no trae código se va a buscar uno y no vuelve (Baymard).
  "cart.promoToggle": { es: "¿Tienes un código de descuento?", en: "Have a discount code?" },
  // Entrega estimada. La CIFRA sale de lib/entrega.ts (una sola para todo el
  // sitio y por mercado); aquí solo va el rótulo.
  "cart.deliveryLabel": { es: "Entrega estimada", en: "Estimated delivery" },
  "cart.total": { es: "Total", en: "Total" },
  "cart.summary": { es: "Resumen", en: "Summary" },
  "cart.apply": { es: "Aplicar", en: "Apply" },
  "cart.subtotal": { es: "Subtotal", en: "Subtotal" },
  "cart.discount": { es: "Descuento", en: "Discount" },
  // La moneda NO se escribe aquí: la pone el carrito con lo que devuelve
  // Shopify. Escribirla a mano fue lo que dejó al sitio anunciando dólares
  // después de que la tienda ya cobraba pesos.
  // La usa el despliegue de México (botasleon.mx): ahí el precio lleva IVA.
  "cart.shippingTax": {
    es: "IVA incluido",
    en: "VAT included",
  },
  // La usa botasleon.com: precios en USD, sin IVA mexicano.
  "cart.shippingTaxUs": {
    es: "Envío a todo Estados Unidos",
    en: "Ships across the USA",
  },
  // El ahorro y lo que se paga, en el pie del carrito (ResumenPago.tsx).
  // El nombre con el que se enseña NUESTRO código en el resumen: el de la
  // promoción, no el código (que no le dice nada a nadie).
  "cart.cintoMitad": {
    es: "Tu cinto al 50% con tus botas",
    en: "Your belt at 50% with your boots",
  },
  "cart.ahorroTotal": { es: "Te ahorras en total", en: "You save in total" },
  "cart.ahorroHoy": { es: "Hoy te ahorras", en: "You save today" },
  // Solo la .mx: ahí el precio lleva IVA y el envío es gratis sin condición
  // (lib/shipping-policy.ts). En la .com el envío lo cotiza el checkout.
  "cart.incluye": { es: "IVA y envío incluidos", en: "VAT and shipping included" },
  "cart.envioAlPagar": {
    es: "Envío calculado al pagar",
    en: "Shipping calculated at checkout",
  },
  "cart.checkout": { es: "Pagar", en: "Checkout" },
  // Envío gratis: SOLO existe en el mercado mexicano, hoy sin monto mínimo
  // (ver lib/shipping-policy.ts). El sitio de EE.UU. no renderiza estas claves
  // porque allá el envío pasa de $100 USD y prometerlo gratis sería falso.
  // Van partidas en dos porque useT() no interpola: el monto se arma en JSX.
  "cart.freeShippingAlways": {
    es: "Envío gratis a toda la República",
    en: "Free shipping anywhere in Mexico",
  },
  "cart.freeShippingQualified": {
    es: "Tu pedido lleva envío gratis",
    en: "Your order ships free",
  },
  "cart.freeShippingRemainingPre": { es: "Te faltan ", en: "You're " },
  "cart.freeShippingRemainingPost": {
    es: " para envío gratis",
    en: " away from free shipping",
  },
  // Talla dentro del carrito (se puede agregar desde la tarjeta sin elegirla).
  "cart.chooseSize": { es: "Elige tu talla", en: "Choose your size" },
  "cart.changeSize": { es: "Cambiar", en: "Change" },
  "cart.changeSizeTitle": { es: "Cambiar talla", en: "Change size" },
  // Sin Tax ID no se puede pasar a pagar en la .com (aduana de EE.UU.).
  "cart.taxIdBlocked": {
    es: "Falta tu Tax ID para la aduana — toca aquí para escribirlo",
    en: "We need your Tax ID for U.S. customs — tap here to enter it",
  },
  "cart.sizeBlocked": {
    es: "Elige la talla de cada par para continuar.",
    en: "Choose a size for each pair to continue.",
  },
  "cart.codeError": {
    es: "No se pudo aplicar el código.",
    en: "Couldn't apply the code.",
  },

  // ── Búsqueda (SearchOverlay) ─────────────────────────────────────────
  "search.close": { es: "Cerrar búsqueda", en: "Close search" },
  "search.placeholder": {
    es: "Buscar botas, marcas, modelos...",
    en: "Search boots, brands, models...",
  },
  "search.term": { es: "Término de búsqueda", en: "Search term" },
  "search.searching": { es: "Buscando", en: "Searching" },
  "search.popular": { es: "Búsquedas populares", en: "Popular searches" },
  "search.noResultsPre": {
    es: "No encontramos productos para",
    en: "We couldn't find any products for",
  },
  "search.noResultsPost": {
    es: ". Intenta otra búsqueda.",
    en: ". Try another search.",
  },
  "search.viewAll": { es: "Ver todos los resultados", en: "View all results" },
  "search.viewProduct": { es: "Ver {title}", en: "View {title}" },

  // ── Accesibilidad / labels de íconos ─────────────────────────────────
  // Rótulos de la barra de navegación del teléfono (BarraInferior).
  "tab.inicio": { es: "Inicio", en: "Home" },
  "tab.explorar": { es: "Explorar", en: "Explore" },
  "tab.whatsapp": { es: "WhatsApp", en: "WhatsApp" },
  "tab.carrito": { es: "Carrito", en: "Cart" },
  "tab.menu": { es: "Menú", en: "Menu" },

  "a11y.home": { es: "BotasLeón — Inicio", en: "BotasLeón — Home" },
  "a11y.search": { es: "Buscar", en: "Search" },
  "a11y.account": { es: "Mi cuenta", en: "My account" },
  "a11y.cart": { es: "Carrito", en: "Cart" },
  "a11y.openMenu": { es: "Abrir menú", en: "Open menu" },
  // La tira que enseña los productos de una promoción dentro de la ficha (ver
  // OpcionesCompra). Textos cortos: compiten con el botón de compra, no con la
  // descripción.
  "tira.par.titulo": {
    es: "Llévate el segundo a mitad de precio.",
    en: "Take the second one at half price.",
  },
  "tira.par.nota": {
    es: "Elígelo aquí mismo. Puedes combinar modelos y colores; el descuento se aplica en el carrito.",
    en: "Pick it right here. Mix models and colors; the discount applies in the cart.",
  },
  "tira.cinto.insignia": { es: "Cinto al 50%", en: "Belt at 50%" },
  "tira.cinto.titulo": {
    es: "Suma un cinto a mitad de precio.",
    en: "Add a belt at half price.",
  },
  "tira.cinto.nota": {
    es: "Llevando botas, el cinto sale a mitad. Se aplica en el carrito.",
    en: "With boots, the belt is half off. Applied in the cart.",
  },
  "tira.talla": { es: "Talla para", en: "Size for" },
  "tira.eligeTalla": { es: "Elige la talla", en: "Choose the size" },
  /**
   * LA SECCIÓN DE COMBOS (app/[lang]/combos).
   *
   * Tres llaves, no las veinte de la página vieja: aquella era un armador con
   * dos bloques, rótulos y totales; esta es una rejilla y solo necesita
   * encabezado. Ver el comentario de la página.
   *
   * NINGUNA PROMETE AHORRO. Los quince combos llegaron a Shopify sin precio de
   * comparación, así que el sitio no puede probar que cuesten menos que las dos
   * piezas por separado, y un "ahorras" sin respaldo es justo lo que esta
   * tienda no escribe. Lo que dice el texto es lo que se puede comprobar
   * abriendo cualquiera de las fichas: una piel, dos piezas, dos tallas que
   * elige el cliente y un solo pedido.
   */
  /**
   * LOS DOS RÓTULOS DE TALLA DE UN COMBO.
   *
   * Hasta aquí se pintaba el nombre que trae la opción de Shopify, que está
   * escrito en español ("Talla de bota"). En la .mx da igual, pero en
   * botasleon.com el sitio se lee en inglés y el selector diría "TALLA DE
   * BOTA" en medio de una ficha en inglés. Se traducen aquí, con las dos
   * únicas medidas que un combo tiene; cualquier otra opción de talla que
   * aparezca algún día sigue cayendo al nombre de Shopify.
   */
  "pdp.tallaBota": { es: "Talla de bota", en: "Boot size" },
  "pdp.tallaCinto": { es: "Talla del cinturón", en: "Belt size" },
  "combos.eyebrow": { es: "Combos", en: "Combos" },
  "combos.titulo": { es: "Bota y cinturón, de la misma piel", en: "Boot and belt, same leather" },
  // La leyenda de la FILA DE LA PORTADA. Una sola línea, como la de los
  // cintos: ahí la sección es una muestra entre otras seis y el párrafo largo
  // de /combos rompería el ritmo de la página.
  "combos.home.desc": {
    es: "El par y su cinturón, cortados de la misma piel y en un solo pedido.",
    en: "The pair and its belt, cut from the same hide and shipped in one order.",
  },
  "combos.intro": {
    es: "Cada combo trae el par y su cinturón cortados de la misma piel. Eliges tu talla de bota y tu talla de cinturón en la ficha, y las dos piezas salen en un solo pedido.",
    en: "Each combo brings the pair and its belt cut from the same hide. You pick your boot size and your belt size on the product page, and both pieces ship in a single order.",
  },
  // LA TIRA DEL CINTO, DENTRO DE CADA FICHA DE BOTA. Es lo que queda de la
  // promoción bota + cinto desde que se quitó la página /combos (2026-12-01):
  // el descuento sigue vivo en Shopify y se sigue ofreciendo aquí, que es
  // donde de verdad se decide la compra.
  "sugerencia.titulo": {
    es: "Añade un cinto a mitad de precio",
    en: "Add a belt at half price",
  },
  "sugerencia.nota": {
    es: "Llevando botas, el cinto sale a la mitad. Uno por pedido, sin código.",
    en: "With boots, the belt is half off. One per order, no code needed.",
  },
  // Sin promoción viva no se habla de mitades: es un cinto, a su precio.
  "sugerencia.tituloSolo": { es: "Complétalo con un cinto", en: "Finish it with a belt" },
  "sugerencia.juego": { es: "Del mismo tono que tu bota", en: "Same tone as your boot" },
  "sugerencia.medida": { es: "Medida del cinto (pulgadas)", en: "Belt size (inches)" },
  "sugerencia.eligeMedida": { es: "Elige la medida", en: "Pick the size" },
  "sugerencia.agregar": { es: "Agregar el cinto", en: "Add the belt" },
  "tira.ahorras": { es: "Ahorras", en: "You save" },
  "opciones.titulo": { es: "Qué te llevas", en: "What you're getting" },
  "opciones.solo": { es: "Solo la bota", en: "The boot only" },
  "opciones.cinto": { es: "+ un cinto a mitad de precio", en: "+ a belt at half price" },
  "opciones.par": { es: "+ un segundo par a mitad de precio", en: "+ a second pair at half price" },
  "tira.soloBota": { es: "Solo la bota", en: "Boot only" },
  "tira.ahorrasDesde": { es: "Ahorras desde", en: "Save from" },
  "tira.elegir": { es: "Elegir", en: "Choose" },
  "tira.par.instruccion": {
    es: "¿Cuál segundo par?",
    en: "Which second pair?",
  },
  "tira.cinto.instruccion": {
    es: "¿Cuál cinto?",
    en: "Which belt?",
  },
  "tira.par.conjunto": { es: "Los dos pares", en: "Both pairs" },
  "tira.cinto.conjunto": { es: "Bota + cinto", en: "Boot + belt" },
  "a11y.closeMenu": { es: "Cerrar menú", en: "Close menu" },
  "a11y.nav": { es: "Navegación", en: "Navigation" },
  "a11y.language": { es: "Idioma", en: "Language" },

  // ── Estado vacío de catálogo (EmptyProductsState) ────────────────────
  "empty.title": {
    es: "Estamos preparando el catálogo",
    en: "We're preparing the catalog",
  },
  "empty.desc": {
    es: "Nuestras primeras botas están en camino. Vuelve pronto.",
    en: "Our first boots are on the way. Check back soon.",
  },


  // ── Josepha (landing propia, /josepha) ───────────────────────────────
  // Su frase en Shopify solo está en español, así que aquí van textos
  // propios: la página se publica en los dos idiomas y en los dos mercados.
  "josepha.eyebrow": { es: "Una casa de León", en: "A house from León" },
  "josepha.lead": {
    es: "Tres botines para mujer, hechos a mano en León. Tacón de bloque, punta de bota y nada de disfraz: se ponen para salir.",
    en: "Three ankle boots for women, handmade in León. Block heel, western toe, no costume: made for going out.",
  },
  "josepha.back": { es: "Botas León", en: "Botas León" },
  "josepha.backAria": {
    es: "Volver al catálogo de Botas León",
    en: "Back to the Botas León catalog",
  },
  "josepha.sizes": { es: "Tallas", en: "Sizes" },
  "josepha.pickSize": { es: "Escoge tu talla", en: "Pick your size" },
  // El visor de fotos. La página no manda a ninguna otra: al tocar una foto se
  // abre encima, no se navega.
  "josepha.zoom": { es: "Ver la foto en grande", en: "See the photo larger" },
  "josepha.zoomClose": { es: "Cerrar la foto", en: "Close the photo" },
  "josepha.zoomPrev": { es: "Foto anterior", en: "Previous photo" },
  "josepha.zoomNext": { es: "Foto siguiente", en: "Next photo" },
  "josepha.see": { es: "Verlo completo", en: "See the full boot" },
  "josepha.soldOut": { es: "Agotado", en: "Sold out" },
  // Cierre de la página. La primera versión decía "los tres cuestan lo mismo,
  // lo único que escoges es cuál": un acertijo que terminaba en un
  // encogimiento de hombros, y que además repetía la idea de la entrada. Esta
  // nombra los tres acabados que el visitante acaba de ver al bajar —negro,
  // pitón y plata— y dice algo de quien se las pone, sin sermón.
  "josepha.closing": {
    es: "Negro, pitón o plata. Ninguna de las tres es la discreta.",
    en: "Black, python or silver. Not one of the three is the quiet one.",
  },
  // El botón de la banda de la portada (BandaJosepha). "Verlo completo" es de
  // un botín suelto; esta lleva a la colección entera.
  "josepha.verColeccion": { es: "Ver la colección", en: "See the collection" },

  // ── Ofertas visibles en todo el sitio ────────────────────────────────
  // El descuento vive en Shopify y se aplica en el carrito; desde el
  // 2026-11-10 además se ENSEÑA en tarjeta y ficha. Ver lib/ofertas/.
  "oferta.ahorras": { es: "Ahorras", en: "You save" },
  "oferta.ahorraste": { es: "Ahorraste en este pedido", en: "You saved on this order" },
  // UNA ENTRADA POR EVENTO, y los nombres propios NO se traducen: "Cyber
  // Monday" se llama igual en León que en Dallas, y traducirlo rompería el
  // único nombre que el cliente ya reconoce. "Ofertas" sí, porque esa es la
  // palabra honesta de fuera de campaña, no una marca.
  "oferta.nombre.blackfriday": { es: "Black Friday", en: "Black Friday" },
  "oferta.nombre.cibermonday": { es: "Cyber Monday", en: "Cyber Monday" },
  "oferta.nombre.ofertas": { es: "Ofertas", en: "Deals" },
  "oferta.hasta": { es: "Hasta {pct}% menos", en: "Up to {pct}% off" },
  "oferta.verOfertas": { es: "Ver las ofertas", en: "See the deals" },
  "oferta.ordenDescuento": { es: "Mayor descuento", en: "Biggest discount" },
  "oferta.vacia": { es: "Sin ofertas por ahora", en: "No deals right now" },
  "oferta.vaciaSub": {
    es: "Cuando haya botas con descuento aparecerán aquí.",
    en: "Boots with a discount will show up here.",
  },
  "oferta.verCatalogo": { es: "Ver catálogo completo", en: "See the full catalog" },
  "oferta.cuantas": { es: "en {n} pares", en: "on {n} pairs" },

  // LA ANTESALA: la campaña está anunciada y todavía no empieza, así que no
  // hay descuentos que simular. Ver enAntesala() en lib/ofertas/config.ts.
  //
  // SIN NOMBRE DE CAMPAÑA. Decía "Buen Fin en Botas León", y como la antesala
  // no se pinta con el interruptor apagado, eso era una bomba callada: al
  // encender la siguiente campaña habría anunciado el Buen Fin en pleno Black
  // Friday, y nadie lo habría visto venir porque hoy no sale en pantalla.
  "oferta.antesalaTitulo": {
    es: "Las mayores ofertas del año",
    en: "The biggest deals of the year",
  },
  "oferta.antesalaFechas": {
    es: "Del {ini} al {fin} de noviembre",
    en: "November {ini}–{fin}",
  },
  // CONVENCE CON LO QUE ES VERDAD, no con escasez inventada. Lo único que se
  // afirma aquí está comprobado: la fecha, que son cuatro días, y que las
  // botas se hacen a mano. Un "quedan pocas" sin saber el inventario por
  // talla es la clase de frase que se desmiente sola en el carrito.
  "oferta.antesalaAviso": {
    es: "Arranca el viernes {ini} a las 00:00 y dura cuatro días. Son botas hechas a mano en León, y estos son los precios más bajos que van a tener en todo el año. Si ya sabes cuál quieres, escríbenos y te la apartamos.",
    en: "Starts Friday the {ini} at midnight and runs four days. These boots are handmade in León, and this is the lowest they'll be priced all year. If you already know which pair you want, message us and we'll hold it.",
  },
  "oferta.antesalaWhatsapp": { es: "Apártala por WhatsApp", en: "Hold it on WhatsApp" },
  "josepha.allBrands": { es: "Ver las catorce casas", en: "See all fourteen houses" },
  "josepha.oneOf": {
    es: "Josepha es una de las catorce casas de León que trabajan con nosotros.",
    en: "Josepha is one of the fourteen houses in León we work with.",
  },

  // ── Ventana emergente (PopupPromo) ───────────────────────────────────
  // El CONTENIDO (imagen, eyebrow, título, mensaje, botón y código) sale del
  // metaobjeto `popup` de Shopify, no de aquí: aquí solo vive el chrome, que
  // sí hay que traducir.
  "promo.dialogLabel": {
    es: "Promoción de inauguración",
    en: "Grand opening promotion",
  },
  "promo.closeAria": { es: "Cerrar promoción", en: "Close promotion" },
  "promo.close": { es: "Cerrar", en: "Close" },
  "promo.off": { es: "de descuento", en: "off" },

  // ── Aviso de cookies (CookiesBanner) ─────────────────────────────────
  "cookies.dialogLabel": { es: "Aviso de cookies", en: "Cookie notice" },
  "cookies.title": { es: "Usamos cookies 🍪", en: "We use cookies 🍪" },
  "cookies.body": {
    es: "Nos ayudan a mostrarte mejores botas, recordar tu carrito y mejorar la tienda. Al aceptar todas, nos das una mano para seguir mejorando tu experiencia. Lee nuestro",
    en: "They help us show you better boots, remember your cart and improve the store. By accepting all, you help us keep improving your experience. Read our",
  },
  "cookies.privacyLink": { es: "aviso de privacidad", en: "privacy notice" },
  "cookies.acceptAll": {
    es: "Aceptar todas las cookies",
    en: "Accept all cookies",
  },
  "cookies.necessary": { es: "Solo las necesarias", en: "Only necessary" },
  // La barra dice lo justo: quien quiera el detalle entra al aviso de
  // privacidad. Un párrafo largo en una franja de tres renglones no lo lee
  // nadie y sí estorba.
  "cookies.barra": {
    es: "Usamos cookies para recordar tu carrito y mejorar la tienda. Lee nuestro",
    en: "We use cookies to remember your cart and improve the store. Read our",
  },
  "cookies.accept": { es: "Aceptar", en: "Accept" },
  "cookies.reject": { es: "Rechazar", en: "Decline" },

  // ══ Sistema visual v3 (informe de rediseño, sep 2026) ═════════════════
  // Todas las llaves nuevas viven aquí y se añaden de una sola vez, para que
  // ningún lote del rediseño tenga que abrir este archivo y pisar a otro.
  //
  // OJO CON EL MERCADO: lo que solo es cierto en México va envuelto en el
  // componente con isMX / ENVIO_GRATIS_SIEMPRE / HAY_MSI / admiteCambioDeTalla,
  // NUNCA con locale === "es" — botasleon.com/es es venta de Estados Unidos.

  // ── Barra de avisos: TRES promesas, y cuál se ve lo decide el MERCADO ──
  // Las de México y las de Estados Unidos no son traducciones la una de la
  // otra: son promesas distintas porque los dos negocios son distintos. Cada
  // una existe en los dos idiomas porque botasleon.com también se lee en
  // español y botasleon.mx podría leerse en inglés algún día.
  //
  // Todas están comprobadas contra Shopify, no copiadas de un informe:
  //   · envío gratis MX  → carrito real a Oaxaca: $0.00
  //   · 3 meses          → MESES_MSI en lib/msi.ts, que es lo que hoy ofrece
  //                        Shopify Payments. Si allá cambia, cambia ahí.
  //
  // EN ESTADOS UNIDOS NO HAY ENVÍO GRATIS Y NO SE ANUNCIA (2026-11-19). Aquí
  // vivió "aviso.usEnvio" = "Free shipping on every order", apoyado en una
  // medición de carritos a Dallas que salían en $0.00. El dueño lo desmintió
  // de frente: "¿por qué pusiste eso? si cobramos envío. El envío es gratis en
  // México". Su palabra sobre lo que cobra su tienda vale más que una medición
  // de hace semanas, y además lib/shipping-policy.ts siempre dijo lo mismo que
  // él —"NO hay envío gratis... prometerlo fue el bug que hubo que barrer del
  // sitio entero"—: el aviso era un resto de ese bug, vivo en la barra.
  //
  // SI ALGUIEN LO QUIERE DE VUELTA: primero que cambie ENVIO_GRATIS_SIEMPRE en
  // lib/shipping-policy.ts, que es la fuente de verdad, y que lo confirme con
  // la tarifa de Shopify. Una llave suelta en el diccionario no puede volver a
  // ser la que decide lo que cobra la tienda.
  "aviso.mxEnvio": {
    es: "Envío gratis a toda la República",
    en: "Free shipping anywhere in Mexico",
  },
  "aviso.mxMeses": { es: "3 meses sin intereses", en: "3 months interest-free" },
  "aviso.mxTalla": {
    es: "Asesoría de talla por WhatsApp antes de pagar",
    en: "Sizing help on WhatsApp before you pay",
  },
  // Pedido del dueño (2026-10-21). Es verdad sin matices: el cobro lo hace el
  // checkout de Shopify, que es quien guarda la tarjeta, no este sitio.
  "aviso.pagoSeguro": { es: "Pago seguro", en: "Secure checkout" },
  "aviso.usHecho": {
    es: "Hechas a mano en León, México",
    en: "Handmade in León, Mexico",
  },
  // Más corta que su gemela de México a propósito: con la frase larga la barra
  // ocupaba tres renglones y 70px en un teléfono, contra los 50 de la mexicana.
  // La de México lleva el texto que pidió el dueño, palabra por palabra.
  "aviso.usTalla": {
    es: "Asesoría de talla por WhatsApp",
    en: "Sizing help on WhatsApp",
  },
  // ARANCELES EN EL CINTILLO, pedido del dueño el 2026-11-19: no le bastaba
  // con la ficha, lo quiere arriba. Va LA PRIMERA de la lista americana
  // porque es la objeción que de verdad frena una compra de exportación —el
  // envío gratis y el hecho a mano no sirven de nada si el comprador teme un
  // cobro al recibir—.
  //
  // CORTÍSIMA A PROPÓSITO, como aviso.usTalla: en esta barra cada palabra de
  // más empuja un renglón entero en un teléfono. Las dos cosas que tienen que
  // caber son el precio final (sin aranceles) y por qué (el certificado); el
  // tratado completo está en /envios y en el FAQ.
  //
  // No existe gemela mexicana y no debe existir: en la .mx no hay aduana que
  // cruzar. Por eso vive solo en la lista de PROMESAS_BARRA de EE.UU.
  "aviso.usAranceles": {
    es: "Sin aranceles, certificado T-MEC",
    en: "No tariffs — USMCA certified",
  },
  // Redactada y lista, pero APAGADA. Ver PAGO_EN_4 en lib/promesas.ts.
  "aviso.usPago4": { es: "Paga en 4 con Shop Pay", en: "Pay in 4 with Shop Pay" },

  // ── Cintillo de temporada (la rebaja de noviembre de 2026) ───────────
  // EN LOS DOS MERCADOS, por encargo del dueño (2026-11-18). El Buen Fin era
  // mexicano; Black Friday y Cyber Monday son de los dos lados, así que aquí
  // el inglés no es decorativo: es lo que ve botasleon.com.
  //
  // El nombre va partido en dos renglones porque así se compone un lockup de
  // campaña y porque apilado ocupa la mitad de ancho, que es lo que deja
  // sitio al cronómetro grande en un teléfono.
  //
  // SE PARTE POR EVENTO, no con dos llaves fijas. Eran `temporada.bf1` y
  // `temporada.bf2` con "Black" y "Friday" escritos dentro, así que el día que
  // la campaña cambió de nombre —2026-11-30, de Black Friday a Cyber Monday—
  // la franja habría seguido diciendo Black Friday mientras el menú, el
  // carrito y el título de /ofertas ya decían Cyber Monday. Ahora la llave
  // lleva el evento dentro y el nombre lo elige el calendario.
  "temporada.lockup1.blackfriday": { es: "Black", en: "Black" },
  "temporada.lockup2.blackfriday": { es: "Friday", en: "Friday" },
  "temporada.lockup1.cibermonday": { es: "Cyber", en: "Cyber" },
  "temporada.lockup2.cibermonday": { es: "Monday", en: "Monday" },
  // Fuera de campaña el cintillo no se pinta; la fila existe para que una
  // llave que falte no salga impresa tal cual en la franja (t() devuelve la
  // llave cuando no la encuentra). Sin segunda palabra: no es un lockup de
  // dos renglones, es una palabra sola.
  "temporada.lockup1.ofertas": { es: "Ofertas", en: "Deals" },
  "temporada.lockup2.ofertas": { es: "", en: "" },
  // EL ÚLTIMO DÍA, que es lo único nuevo que tiene que decir el Cyber Monday
  // de esta tienda: no es otra promoción, es el día en que se acaba la que ya
  // hay. Es verificable (el cierre está en Shopify) y se apaga solo.
  "temporada.ultimoDia": { es: "Último día", en: "Last day" },
  // EL LEMA. Lo eligió el dueño y es lo único que de verdad convence: no
  // describe un mecanismo (un porcentaje, unas fechas), hace una promesa
  // comparativa que el cliente puede verificar el resto del año.
  "temporada.lema": {
    es: "Las mayores ofertas del año",
    en: "The biggest deals of the year",
  },
  "temporada.fechas": {
    es: "Del {ini} al {fin} de noviembre",
    en: "November {ini}\u2013{fin}",
  },
  "temporada.hasta": { es: "Hasta {pct}% menos", en: "Up to {pct}% off" },

  /* ── OFERTAS DE LA SEMANA (13 al 20 de diciembre de 2026) ──────────────
   *
   * Campaña de la casa, no una fecha del calendario comercial, y pensada para
   * repetirse. Por eso NINGUNA de estas cadenas lleva el mes ni el día de la
   * semana escritos dentro: los pone `lib/ofertas/fechas.ts` leyendo
   * `SEMANA_FIN` con Intl. Las entradas de la antesala de noviembre, dos
   * bloques más arriba, llevan "de noviembre" cosido a la frase — que es
   * justo lo que hay que dejar de hacer.
   *
   * El inglés está completo aunque hoy no se vea: la campaña es solo de
   * México (CAMPANA_SOLO_MX) y en botasleon.com no se pinta nada de esto. El
   * día que una semana sea de las dos tiendas, no hay que volver aquí.
   */
  "oferta.nombre.semana": { es: "Ofertas de la semana", en: "Weekly deals" },
  // El lockup partido en dos, como el de Black Friday. El cintillo de la
  // semana no lo usa —no es una franja de lockup y cronómetro, es un
  // renglón—, pero `llavesLockup()` existe para todos los eventos y una llave
  // que falte se imprime tal cual.
  "temporada.lockup1.semana": { es: "Ofertas", en: "Weekly" },
  "temporada.lockup2.semana": { es: "de la semana", en: "deals" },
  // En minúscula a propósito: va en medio del renglón de la barra, detrás del
  // nombre de la campaña, no al principio de una frase. `temporada.hasta` es
  // la misma idea capitalizada, para donde sí empieza frase.
  "semana.hasta": { es: "hasta {pct}% menos", en: "up to {pct}% off" },
  // {dia} es el día de la semana ("domingo") y {d} el del mes (20); los dos
  // salen de la fecha de cierre, así que no pueden desmentirla.
  "semana.terminaCorto": { es: "termina el {dia} {d}", en: "ends {dia} {d}" },
  "semana.termina": {
    es: "Termina el {dia} {d} de {mes}",
    en: "Ends {dia}, {mes} {d}",
  },
  /* SOLO EL PRIMER DÍA. Es una promesa de ENTREGA, la única del sitio que
     depende del calendario y no de Shopify, y por eso se apaga sola al día
     siguiente (lo decide el reloj del navegador, no el build). Del 14 en
     adelante no se menciona la Navidad en ninguna parte: con menos días por
     delante, la misma frase pasa de argumento a riesgo. */
  "semana.navidad": {
    es: "Pide hoy y llega antes de Navidad",
    en: "Order today and it arrives before Christmas",
  },
  // El combo destacado va a PRECIO NORMAL: el rótulo dice que es el combo de
  // la semana, no que esté rebajado. Ver COMBO_DE_LA_SEMANA en config.ts.
  "semana.combo": { es: "Combo de la semana", en: "Combo of the week" },
  // La fecha de caducidad en la tarjeta y en la ficha, en corto: ahí compite
  // con el precio, el tachado, el ahorro y los meses sin intereses.
  "oferta.hastaFecha": {
    es: "Oferta hasta el {d} de {mesCorto}",
    en: "Deal through {mesCorto} {d}",
  },
  // Solo donde existen: el checkout en dólares no ofrece meses sin intereses,
  // que son de la banca mexicana. Lo decide HAY_MSI, por mercado.
  "temporada.msi": { es: "Meses sin intereses", en: "Interest-free months" },
  // DICE QU\u00c9 EMPIEZA, no solo "empieza": un "empieza en 2 d\u00edas" a secas, junto
  // a precios que ya pueden estar rebajados, invita a esperar a una rebaja
  // que quiz\u00e1 ya est\u00e1 puesta.
  // EL NOMBRE VA INTERPOLADO. Decía "Black Friday empieza en" con el nombre
  // dentro, y eso es una bomba callada: la antesala solo se pinta antes de que
  // arranque una campaña, así que al encender la siguiente habría anunciado la
  // anterior y nadie lo habría visto venir, porque hoy esta línea no sale en
  // pantalla.
  "temporada.empiezaEn": { es: "{nombre} empieza en", en: "{nombre} starts in" },
  "temporada.terminaEn": { es: "Termina en", en: "Ends in" },
  "temporada.dias": { es: "días", en: "days" },
  "temporada.horas": { es: "hrs", en: "hrs" },
  "temporada.minutos": { es: "min", en: "min" },
  "temporada.segundos": { es: "seg", en: "sec" },

  // ── Promoción con cuenta regresiva ────────────────────────────────────
  // Va en los DOS mercados: el descuento por registro no depende de la moneda,
  // al revés que el envío o los meses. La fecha de fin vive en lib/promocion.ts.
  "promo.texto": {
    es: "10% de descuento al registrarte",
    en: "10% off when you sign up",
  },
  "promo.termina": { es: "termina en", en: "ends in" },

  // ── Tarjeta de producto ──────────────────────────────────────────────
  // El botón "Agregar" se retiró de la tarjeta: competía con la foto y creaba
  // carritos sin talla que no podían pagar. Al pasar el cursor aparece esto.
  "card.chooseSize": { es: "Elegir talla", en: "Choose size" },
  // "Nueva" porque lo que lleva la insignia es una BOTA. Un combo no: es un
  // combo, masculino, y en quince tarjetas seguidas "NUEVA" se lee como una
  // falta de ortografía. En inglés las dos son la misma palabra.
  //
  // PENDIENTE QUE NO ES DE LOS COMBOS: con esta misma llave, un BOTÍN y un
  // CINTURÓN recién subidos también dicen "NUEVA". Viene de antes y se arregla
  // aparte, cuando el dueño decida; aquí solo se atiende lo que esta sección
  // trajo.
  "card.badgeNew": { es: "Nueva", en: "New" },
  "card.badgeNewM": { es: "Nuevo", en: "New" },
  // El badge de outlet se deriva de compareAtPrice (ver lib/utils saleInfo).
  // Hoy no se pinta en ninguna tarjeta: los 103 productos tienen el precio de
  // comparación en 0. Se pintará solo en cuanto el dueño capture uno.
  "card.badgeOutlet": { es: "Outlet", en: "Outlet" },

  // ── Encabezado de sección y buscador ─────────────────────────────────
  "search.headerPlaceholder": {
    es: "¿Qué bota buscas?",
    en: "Which boot are you looking for?",
  },
  "latest.title": { es: "Lo más nuevo", en: "New arrivals" },
  "brand.phraseEyebrow": { es: "Nuestros talleres", en: "Our workshops" },

  // ── Filtros de colección ─────────────────────────────────────────────
  "filters.activeTitle": { es: "Filtros activos", en: "Active filters" },
  "filters.removeAria": {
    es: "Quitar el filtro {label}",
    en: "Remove the {label} filter",
  },
  // La unidad cambia según lo que se esté listando: en /accesorios y en la
  // página de una marca de cintos, "pares" sería mentira.
  "listing.pairs": { es: "pares", en: "pairs" },
  "listing.pair": { es: "par", en: "pair" },
  "listing.pieces": { es: "piezas", en: "items" },
  "listing.piece": { es: "pieza", en: "item" },
  // Un combo no se cuenta en pares ni en piezas: lleva un par Y un cinturón.
  "listing.combo": { es: "combo", en: "combo" },
  "listing.combos": { es: "combos", en: "combos" },

  // ── Ficha: acordeones ────────────────────────────────────────────────
  // "Detalles", NO "Detalles y medidas": comprobado contra la Storefront API
  // que altura de caña, altura de tacón, vira y peso NO existen como dato en
  // ninguno de los 103 productos. Prometer medidas y no darlas sería peor que
  // no tener el acordeón.
  // ── Notas de talla (bajo el selector) ─────────────────────────────────
  // Valen para las 106 botas: hablan de cómo trabaja el taller, no de un
  // modelo. Ver PDPNotasTalla.tsx para por qué no son por producto.
  // LA MEDIDA DE UN CINTO NO ES LA DEL PANTALÓN. Se mide de la hebilla al
  // agujero de en medio, así que va dos pulgadas por encima de la talla de
  // pantalón. Lo pidió el dueño el 2026-10-19: era la duda que llegaba por
  // WhatsApp y la causa de los cambios de cinto.
  "talla.cintoTitulo": { es: "Tu medida:", en: "Your size:" },
  "talla.cinto": {
    es: "dos pulgadas más que tu pantalón. Si usas 32, tu cinto es 34.",
    en: "two inches up from your pants size. If you wear a 32, your belt is a 34.",
  },
  "talla.ajusteTitulo": { es: "Ajuste:", en: "Fit:" },
  "talla.ajuste": {
    es: "queda fiel a tu número; si tienes el empeine alto, sube media talla.",
    en: "true to size; if you have a high instep, go up half a size.",
  },
  // Aquí vivían "talla.modeloTitulo" y "talla.modelo" —«En la foto: Arturo
  // mide 1.78, calza 27 y usa la 27»—. Se borraron el 2026-10-08: no hay
  // ninguna persona en las fotos del catálogo. Ver PDPNotasTalla.tsx.

  // ── Franja de construcción ────────────────────────────────────────────
  // Faltan forro, suela y vira: los dos primeros están vacíos en los 106
  // productos y el tercero no existe como metacampo. Ver PDPConstruccion.tsx.
  "construccion.piel": { es: "Piel", en: "Leather" },
  "construccion.cana": { es: "Caña", en: "Shaft" },
  "construccion.tacon": { es: "Tacón", en: "Heel" },

  // ── Banda del catálogo en la portada ──────────────────────────────────
  // Estaba solo en el pie, al 95% del recorrido de la portada. Ver
  // BandaCatalogo.tsx.
  "catalogo.eyebrow": { es: "El catálogo", en: "The catalog" },
  "catalogo.titulo": {
    es: "Todas las botas, en una sola pieza",
    en: "Every boot, in one piece",
  },
  "catalogo.texto": {
    es: "Las casas de León y sus modelos, con precios y tallas. Se hojea en el navegador o se descarga para verlo sin conexión.",
    en: "The workshops of León and their models, with prices and sizes. Flip through it in the browser or download it to read offline.",
  },
  "catalogo.ver": { es: "Hojear el catálogo", en: "Flip through the catalog" },
  "catalogo.pdf": { es: "Descargar PDF", en: "Download PDF" },

  // ── Compartir la bota ─────────────────────────────────────────────────
  "compartir.boton": { es: "Compartir esta bota", en: "Share this boot" },
  "compartir.botonGenerico": { es: "Compartir", en: "Share" },
  "compartir.whatsapp": { es: "Enviar por WhatsApp", en: "Send on WhatsApp" },
  "compartir.copiar": { es: "Copiar enlace", en: "Copy link" },
  "compartir.copiado": { es: "Enlace copiado", en: "Link copied" },
  "compartir.noCopiado": {
    es: "No se pudo copiar. Copia la dirección de la barra del navegador.",
    en: "Couldn't copy. Copy the address from the browser bar.",
  },

  "pdp.acc.details": { es: "Detalles", en: "Details" },
  "pdp.acc.shipping": { es: "Envíos y cambios", en: "Shipping & exchanges" },
  "pdp.detailToe": { es: "Horma", en: "Toe shape" },
  "pdp.detailLeather": { es: "Piel", en: "Leather" },
  "pdp.detailStyle": { es: "Estilo", en: "Style" },
  "pdp.detailColor": { es: "Color", en: "Color" },

  // ── Ficha: promesas bajo el botón de compra ──────────────────────────
  // Sustituyen a los cuatro íconos genéricos. Cada una se pinta solo si es
  // verdad en ese mercado y para ese producto.
  "promesa.whatsapp": {
    es: "Asesoría de talla por WhatsApp antes de pagar",
    en: "Size advice over WhatsApp before you pay",
  },
  "promesa.envioMx": {
    es: "Envío gratis a toda la República",
    en: "Free shipping anywhere in Mexico",
  },
  "promesa.envioUs": {
    es: "Envío a todo Estados Unidos continental",
    en: "Ships anywhere in the continental USA",
  },
  // Entrega segura. EN LOS DOS MERCADOS, por encargo del dueño (2026-11-19).
  // Dice ASEGURADO Y RASTREABLE y no "garantizamos que llega": /devoluciones
  // §4 deja la resolución de pérdidas y daños en manos de la paquetería o la
  // aseguradora, y la ficha no puede prometer por encima de la política.
  "promesa.entregaSegura": {
    es: "Entrega segura: paquete asegurado y rastreable",
    en: "Secure delivery: insured and trackable",
  },
  // Aranceles. SOLO EN ESTADOS UNIDOS (SIN_ARANCELES_TMEC en lib/promesas.ts),
  // por mercado y no por idioma: botasleon.com/es es venta de exportación y
  // botasleon.mx no cruza ninguna aduana.
  //
  // El español dice "T-MEC (USMCA)" con las dos siglas a propósito: el
  // tratado es el mismo, pero quien recibe la bota en Estados Unidos lo va a
  // oír de la paquetería como USMCA, y la promesa tiene que ser reconocible
  // cuando le toquen la puerta, no solo cuando la lea aquí.
  "promesa.aranceles": {
    es: "No pagas aranceles: tu bota entra por el T-MEC",
    en: "You pay no tariffs: your boots enter under the USMCA",
  },
  "promesa.arancelesNota": {
    es: "Con certificado de origen T-MEC (USMCA) y la documentación de aduana en orden",
    en: "With a USMCA certificate of origin and all customs paperwork in order",
  },
  // Quinta promesa, APAGADA por defecto (PROMESA_VIDEO en lib/promesas.ts).
  // El informe la propone, pero no consta en ninguna parte del repo ni de las
  // políticas que el video se mande siempre: encenderla es decisión del dueño,
  // porque se estaría prometiendo en 103 fichas.
  "promesa.video": {
    es: "Te mandamos video del par exacto antes de enviarlo",
    en: "We send you a video of your exact pair before it ships",
  },
  // Cambio de talla y devolución. DOS REDACCIONES, UNA POR MERCADO, con la
  // misma convención que promesa.envioMx / promesa.envioUs: no son traducción
  // una de la otra porque no prometen lo mismo.
  //
  // MÉXICO lleva las dos cosas, y el reembolso va en el titular y no en la
  // letra chica: es lo que de verdad quita el miedo a comprar una bota que no
  // te puedes probar, y desde el 2026-11-24 es además lo que manda el
  // artículo 56 de la LFPC. Esconderlo sería desperdiciar una obligación que
  // ya se tiene.
  //
  // ESTADOS UNIDOS lleva solo el cambio, y la nota SÍ dice quién paga el
  // regreso. Es la excepción deliberada a lo que pidió el dueño el 2026-11-12
  // ("no hay que ser agresivos, que lo descubran cuando nos contacten"): allá
  // el regreso es un envío internacional de más de cien dólares, no unos
  // pesos de paquetería nacional. Una sorpresa de ese tamaño después de pagar
  // no es discreción, es una devolución de cargo. En México la nota sigue sin
  // decirlo, como él pidió.
  //
  // {dias} lo rellena el componente con DIAS_AVISO_CAMBIO y {habiles} con
  // DIAS_RETRACTO: las dos cifras se escriben UNA vez, en lib/exchange.ts.
  // Ojo con las unidades: {dias} son naturales y {habiles} son hábiles,
  // porque así los cuenta la ley.
  //
  // "SUJETO A EXISTENCIAS" VA EN LA NOTA desde el 2026-11-24, por encargo del
  // dueño. /devoluciones §7 ya lo decía —y ya ofrecía otro modelo o un saldo
  // a favor si no hay la talla—, pero la ficha prometía el cambio a secas, y
  // la ficha es la que ve el cliente antes de pagar: ~100 páginas contra una
  // que casi nadie abre. Una promesa que depende de la bodega tiene que
  // llevar la condición pegada, no a dos clics.
  //
  // DÓNDE SE PONE IMPORTA EN MÉXICO: la condición cuelga del CAMBIO, nunca
  // del reembolso. El reembolso del artículo 56 no depende de que tengamos
  // nada en la bodega, así que en la nota mexicana "sujeto a existencias" va
  // dentro de la frase del cambio y antes del separador.
  "promesa.cambioMx": {
    es: "Cambio de talla o devolución si no te queda",
    en: "Size exchange or refund if it doesn't fit",
  },
  "promesa.cambioNotaMx": {
    es: "{dias} días para avisar del cambio, sujeto a existencias de tu talla · {habiles} días hábiles para devolver y recuperar tu dinero",
    en: "{dias} days to request an exchange, subject to stock in your size · {habiles} business days to return it for a refund",
  },
  "promesa.cambioUs": {
    es: "Cambio de talla si no te queda",
    en: "Size exchange if it doesn't fit",
  },
  "promesa.cambioNotaUs": {
    es: "{dias} días para avisar, sujeto a existencias de tu talla · sin estrenar · el envío de regreso a México lo pagas tú",
    en: "{dias} days to tell us, subject to stock in your size · unworn · you cover return shipping to Mexico",
  },

  // ── Ficha: complemento con cinto ─────────────────────────────────────
  "cintos.eyebrow": { es: "Va bien con", en: "Goes well with" },
  "cintos.title": { es: "Complementa con un cinto", en: "Finish it with a belt" },
  "cintos.cta": { es: "Ver los cintos", en: "Shop belts" },
  // Título de la fila de tarjetas de cintos en la portada (Cinturones.tsx).
  "cinturones.eyebrow": { es: "Accesorios", en: "Accessories" },
  "cinturones.titulo": { es: "Cinturones", en: "Belts" },
  "cintos.desc": {
    es: "Piel labrada a mano en León, del mismo oficio que tu bota.",
    en: "Leather hand-tooled in León, from the same craft as your boots.",
  },

  // ── Reseñas ──────────────────────────────────────────────────────────
  // El resumen de estrellas se oculta cuando no hay ninguna, pero el enlace
  // para escribir la primera se queda: con 8 reseñas en toda la tienda, esa
  // es la única vía de que el número crezca.
  "review.beFirst": { es: "Sé el primero en reseñarla", en: "Be the first to review it" },
  "review.onModel": { es: "Sobre {modelo}", en: "On {modelo}" },

  // ── Pie y mapa ───────────────────────────────────────────────────────
  "footer.catalogDownload": {
    es: "Descargar catálogo (PDF)",
    en: "Download catalog (PDF)",
  },
  "store.mapPlaceholder": { es: "Toca para ver el mapa", en: "Tap to load the map" },

  // ── Tercera tarjeta del trío de la portada ───────────────────────────
  // Era Outlet y llevaba a una página vacía: los 103 productos tienen el
  // precio de comparación en 0, así que /outlet no lista ni una bota.
  // Tercera tarjeta de categorías: OUTLET, por decisión del dueño
  // (2026-09-17). El título es el mismo h1 de /outlet.
  "cat.outlet.eyebrow": { es: "Outlet", en: "Outlet" },
  "cat.outlet.title": { es: "Ofertas y liquidación", en: "Sale & Clearance" },
  "cat.outlet.desc": {
    es: "Últimos pares y precios de liquidación. Cuando hay, están aquí.",
    en: "Last pairs and clearance prices. When there are any, they're here.",
  },
  "cat.exotic.eyebrow": { es: "Categoría", en: "Category" },
  "cat.exotic.title": { es: "Exóticas", en: "Exotics" },
  "cat.exotic.desc": {
    es: "Pitón, caimán, avestruz y mantarraya. Lo más fino del taller.",
    en: "Python, alligator, ostrich and stingray. The finest work in the shop.",
  },

}
