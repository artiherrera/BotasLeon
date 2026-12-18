/**
 * Los 32 estados con su código ISO, que es lo que pide Shopify en
 * `provinceCode`. Mandar el nombre en vez del código hace que la dirección
 * entre incompleta y la guía de envío salga mal.
 *
 * Las claves son exactamente las opciones del desplegable del formulario, así
 * que la búsqueda nunca falla por un acento o una mayúscula.
 */
export const ESTADOS_MX: Record<string, string> = {
  "Aguascalientes": "AGU",
  "Baja California": "BCN",
  "Baja California Sur": "BCS",
  "Campeche": "CAM",
  "Chiapas": "CHP",
  "Chihuahua": "CHH",
  "Ciudad de México": "CMX",
  "Coahuila": "COA",
  "Colima": "COL",
  "Durango": "DUR",
  "Estado de México": "MEX",
  "Guanajuato": "GUA",
  "Guerrero": "GRO",
  "Hidalgo": "HID",
  "Jalisco": "JAL",
  "Michoacán": "MIC",
  "Morelos": "MOR",
  "Nayarit": "NAY",
  "Nuevo León": "NLE",
  "Oaxaca": "OAX",
  "Puebla": "PUE",
  "Querétaro": "QUE",
  "Quintana Roo": "ROO",
  "San Luis Potosí": "SLP",
  "Sinaloa": "SIN",
  "Sonora": "SON",
  "Tabasco": "TAB",
  "Tamaulipas": "TAM",
  "Tlaxcala": "TLA",
  "Veracruz": "VER",
  "Yucatán": "YUC",
  "Zacatecas": "ZAC",
}

/** Para el desplegable del formulario, en orden alfabético. */
export const NOMBRES_ESTADOS = Object.keys(ESTADOS_MX)
