#!/usr/bin/env bash
#
# REFRESCAR LOS PRECIOS CON DESCUENTO, AHORA MISMO.
#
# Para cuándo: acabas de crear, ampliar o apagar un descuento automático en
# Shopify y quieres que el sitio se entere sin esperar al refresco por hora.
#
#   ./scripts/refrescar-ofertas.sh          # las dos tiendas
#   ./scripts/refrescar-ofertas.sh mx       # solo botasleon.mx
#   ./scripts/refrescar-ofertas.sh main     # solo botasleon.com
#
# QUÉ HACE. Arranca un build de Amplify en la rama que toque. El prebuild mete
# cada bota a un carrito de Shopify y anota lo que la caja cobra de verdad
# (storefront/scripts/generate-descuentos.mjs), así que al terminar el build el
# sitio enseña exactamente lo que se va a cobrar. Tarda lo que tarde el build,
# entre cinco y diez minutos.
#
# POR QUÉ NO HAY NADA MÁS RÁPIDO. Los descuentos automáticos de Shopify no
# existen fuera de un carrito: la Storefront API no los expone en el producto.
# Y el HTML de este sitio se hornea en el build y no se regenera solo —medido
# el 2026-12-14: x-nextjs-cache HIT y el mismo HTML byte a byte entre
# peticiones, aunque las páginas declaren revalidate = 60—. Un build es, hoy,
# la única forma de cambiar un precio publicado.
#
# NO HACE FALTA PARA CERRAR UNA CAMPAÑA. Desde el 2026-12-14 el sitio lleva un
# candado en el navegador (storefront/src/lib/ofertas/caducidad.ts): pasada la
# fecha de fin de ofertas.config.ts vuelve solo a precio de lista aunque nadie
# despliegue. Esto sirve para ENCENDER o CAMBIAR, que es lo que el candado no
# puede adivinar.
#
# Requiere las credenciales de AWS ya configuradas (las mismas del despliegue).

set -euo pipefail

APP_ID="dlrgtndu7af79"
RAMAS=("${@:-main mx}")
# shellcheck disable=SC2206
RAMAS=(${RAMAS[*]})

for RAMA in "${RAMAS[@]}"; do
  case "$RAMA" in
    main) SITIO="botasleon.com (USD)" ;;
    mx)   SITIO="botasleon.mx (MXN)" ;;
    *)    echo "Rama desconocida: '$RAMA'. Usa 'main', 'mx' o nada." >&2; exit 1 ;;
  esac

  JOB=$(aws amplify start-job \
    --app-id "$APP_ID" \
    --branch-name "$RAMA" \
    --job-type RELEASE \
    --query 'jobSummary.jobId' --output text)

  echo "$SITIO -> build #$JOB en marcha"
done

echo
echo "Para seguirlo:"
echo "  aws amplify list-jobs --app-id $APP_ID --branch-name mx --max-results 1 \\"
echo "    --query 'jobSummaries[0].{job:jobId,status:status}' --output table"
