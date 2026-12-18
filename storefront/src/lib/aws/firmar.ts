import { createHash, createHmac } from "node:crypto"

/**
 * Firma SigV4 a mano, sin el SDK de AWS.
 *
 * POR QUÉ A MANO. `@aws-sdk/client-dynamodb` arrastra unas cuarenta
 * dependencias, y este proyecto despliega contra un techo duro: Amplify corta
 * el artefacto en 220 MB y el sitio ya ronda los 194. No es manía de
 * minimalismo — el 2026-09-28 pasarse de ese límite dejó botasleon.com dos
 * despliegues sin publicar, y lo peor es que el sitio no se cae: se congela en
 * la versión anterior y nadie se entera. Para tres operaciones (poner, leer,
 * actualizar) no vale la pena arriesgar eso.
 *
 * DE DÓNDE SALEN LAS CREDENCIALES. Del entorno, que es donde Lambda las
 * inyecta a partir del rol de cómputo: AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY
 * y AWS_SESSION_TOKEN. En local salen del perfil de la terminal. Aquí no se
 * escribe ninguna clave.
 *
 * Implementa el proceso de firma versión 4 tal cual lo publica AWS: petición
 * canónica → cadena por firmar → clave derivada por fecha, región y servicio →
 * firma. Si algo se desvía un byte, AWS responde 403 y no dice dónde, así que
 * esto está probado contra la tabla de verdad.
 */

const sha256 = (d: string) => createHash("sha256").update(d, "utf8").digest("hex")
const hmac = (clave: Buffer | string, d: string) => createHmac("sha256", clave).update(d, "utf8").digest()

export type Credenciales = {
  accessKeyId: string
  secretAccessKey: string
  sessionToken?: string
}

/** Las credenciales del entorno, o null si no hay (y entonces no se llama a AWS). */
export function credencialesDelEntorno(): Credenciales | null {
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY
  if (!accessKeyId || !secretAccessKey) return null
  return { accessKeyId, secretAccessKey, sessionToken: process.env.AWS_SESSION_TOKEN }
}

/**
 * Cabeceras firmadas para una llamada a un servicio de AWS.
 * `objetivo` es el X-Amz-Target, por ejemplo DynamoDB_20120810.PutItem.
 */
export function cabecerasFirmadas(opciones: {
  servicio: string
  region: string
  host: string
  objetivo: string
  cuerpo: string
  credenciales: Credenciales
  ahora?: Date
}): Record<string, string> {
  const { servicio, region, host, objetivo, cuerpo, credenciales } = opciones
  const ahora = opciones.ahora ?? new Date()

  const amzFecha = ahora.toISOString().replace(/[:-]|\.\d{3}/g, "") // 20260101T000000Z
  const fecha = amzFecha.slice(0, 8)
  const hashCuerpo = sha256(cuerpo)

  // Van en MINÚSCULAS y ORDENADAS. El token de sesión entra en la firma cuando
  // existe; dejarlo fuera da un 403 silencioso.
  const cabeceras: Record<string, string> = {
    "content-type": "application/x-amz-json-1.0",
    host,
    "x-amz-content-sha256": hashCuerpo,
    "x-amz-date": amzFecha,
    "x-amz-target": objetivo,
  }
  if (credenciales.sessionToken) cabeceras["x-amz-security-token"] = credenciales.sessionToken

  const nombres = Object.keys(cabeceras).sort()
  const canonicas = nombres.map((n) => `${n}:${cabeceras[n].trim()}\n`).join("")
  const firmadas = nombres.join(";")

  const peticionCanonica = ["POST", "/", "", canonicas, firmadas, hashCuerpo].join("\n")
  const alcance = `${fecha}/${region}/${servicio}/aws4_request`
  const porFirmar = ["AWS4-HMAC-SHA256", amzFecha, alcance, sha256(peticionCanonica)].join("\n")

  const kFecha = hmac(`AWS4${credenciales.secretAccessKey}`, fecha)
  const kRegion = hmac(kFecha, region)
  const kServicio = hmac(kRegion, servicio)
  const kFirma = hmac(kServicio, "aws4_request")
  const firma = createHmac("sha256", kFirma).update(porFirmar, "utf8").digest("hex")

  return {
    ...cabeceras,
    Authorization:
      `AWS4-HMAC-SHA256 Credential=${credenciales.accessKeyId}/${alcance}, ` +
      `SignedHeaders=${firmadas}, Signature=${firma}`,
  }
}
