import Image from "next/image"
import { D_MERCADO_PAGO } from "@/components/LogoMercadoPago"
import { isMX } from "@/lib/market"
import { T } from "@/components/T"

/**
 * Los medios de pago que aceptamos, con sus logos oficiales.
 *
 * Encargo del dueño (2026-09-30): que se vean bajo el botón de compra, junto a
 * "Pagar" en el carrito y en el pie. Ver los logos de las tarjetas justo antes
 * de pagar es de las pocas señales que bajan el abandono en una tienda que
 * nadie conoce todavía.
 *
 * LOS LOGOS VAN EN LÍNEA, NO COMO ARCHIVO. Son los SVG oficiales de cada marca
 * —los mismos que ya vivían en public/payment-logos, descargados del paquete
 * MIT de aaronfagan— pegados tal cual: ni redibujados ni "adaptados". Al ir
 * dentro del marcado no hay una petición por logo ni un parpadeo al cargar, y
 * nada sale de nuestro dominio.
 *
 * Los ids internos de cada SVG van prefijados con la marca. Sin eso, tres
 * logos en la misma página comparten `clip0_...` y el navegador aplica el
 * primero a los tres: se ven cuadros de color sin dibujo.
 *
 * OXXO VA COMO IMAGEN, no en línea, y no es un capricho: el archivo que entregó
 * el dueño (2026-09-30) es un WebP de 1280x649 con el nombre cambiado a .svg.
 * No hay vector que pegar. Servido con extensión .svg el navegador lo habría
 * rechazado —el tipo no coincide con el contenido—, así que se renombró a
 * .webp y se pinta con <Image>. Sigue saliendo de nuestro dominio: ningún CDN
 * ajeno. Si algún día llega el SVG oficial, se pega aquí como los otros tres y
 * gana nitidez en pantallas de mucha densidad.
 *
 * POR MERCADO, Y SON DOS FILAS DISTINTAS. En botasleon.mx: las tres tarjetas,
 * Mercado Pago y OXXO. En botasleon.com: las tres tarjetas, Apple Pay y
 * PayPal. No es simetría rota por descuido — cada mercado cobra por una caja
 * distinta, y anunciar un medio que el checkout de ese país no ofrece es la
 * misma clase de mentira que un descuento muerto.
 */

type Medio = {
  clave: string
  nombre: string
  /** Vector pegado en línea (las tres tarjetas). */
  dibujo?: React.ReactNode
  /** Mapa de bits servido desde /public (OXXO, por ahora). */
  imagen?: { src: string; ancho: number; alto: number }
}

const VISA: React.ReactNode = (
  <>
<g clipPath="url(#visa-clip0_6278_125833)">
<path d="M780 0H0V500H780V0Z" fill="#1434CB"/>
<path d="M489.823 143.111C442.988 143.111 401.134 167.393 401.134 212.256C401.134 263.706 475.364 267.259 475.364 293.106C475.364 303.989 462.895 313.731 441.6 313.731C411.377 313.731 388.789 300.119 388.789 300.119L379.123 345.391C379.123 345.391 405.145 356.889 439.692 356.889C490.898 356.889 531.19 331.415 531.19 285.784C531.19 231.419 456.652 227.971 456.652 203.981C456.652 195.455 466.887 186.114 488.122 186.114C512.081 186.114 531.628 196.014 531.628 196.014L541.087 152.289C541.087 152.289 519.818 143.111 489.823 143.111ZM61.3294 146.411L60.1953 153.011C60.1953 153.011 79.8988 156.618 97.645 163.814C120.495 172.064 122.122 176.868 125.971 191.786L167.905 353.486H224.118L310.719 146.411H254.635L198.989 287.202L176.282 167.861C174.199 154.203 163.651 146.411 150.74 146.411H61.3294ZM333.271 146.411L289.275 353.486H342.756L386.598 146.411H333.271ZM631.554 146.411C618.658 146.411 611.825 153.318 606.811 165.386L528.458 353.486H584.542L595.393 322.136H663.72L670.318 353.486H719.805L676.633 146.411H631.554ZM638.848 202.356L655.473 280.061H610.935L638.848 202.356Z" fill="white"/>
</g>
<defs>
<clipPath id="visa-clip0_6278_125833">
<rect width="780" height="500" fill="white"/>
</clipPath>
</defs>
  </>
)

const MASTERCARD: React.ReactNode = (
  <>
<g clipPath="url(#mastercard-clip0_6278_125825)">
<path d="M780 0H0V500H780V0Z" fill="#253747"/>
<path d="M211.053 467.045V438.109C211.053 427.041 204.311 419.793 192.736 419.793C186.949 419.793 180.657 421.703 176.33 427.996C172.959 422.715 168.127 419.793 160.879 419.793C156.047 419.793 151.215 421.254 147.395 426.535V420.748H137.281V467.045H147.395V441.481C147.395 433.278 151.721 429.401 158.463 429.401C165.205 429.401 168.577 433.727 168.577 441.481V467.045H178.69V441.481C178.69 433.278 183.522 429.401 189.759 429.401C196.501 429.401 199.872 433.727 199.872 441.481V467.045H211.053ZM361.068 420.748H344.662V406.758H334.549V420.748H325.391V429.906H334.549V451.145C334.549 461.764 338.875 468 350.449 468C354.776 468 359.608 466.539 362.979 464.629L360.057 455.92C357.135 457.831 353.764 458.336 351.348 458.336C346.516 458.336 344.606 455.415 344.606 450.639V429.906H361.012V420.748H361.068ZM446.92 419.737C441.133 419.737 437.256 422.658 434.84 426.479V420.692H424.727V466.989H434.84V440.919C434.84 433.221 438.211 428.839 444.504 428.839C446.414 428.839 448.83 429.345 450.797 429.794L453.718 420.13C451.696 419.737 448.83 419.737 446.92 419.737ZM317.187 424.569C312.356 421.198 305.613 419.737 298.365 419.737C286.791 419.737 279.094 425.524 279.094 434.682C279.094 442.38 284.881 446.762 294.994 448.167L299.826 448.672C305.108 449.628 308.029 451.088 308.029 453.504C308.029 456.875 304.152 459.291 297.41 459.291C290.668 459.291 285.33 456.875 281.959 454.459L277.127 462.157C282.409 466.034 289.657 467.944 296.904 467.944C310.389 467.944 318.143 461.651 318.143 452.999C318.143 444.796 311.85 440.469 302.242 439.008L297.41 438.503C293.084 437.997 289.713 437.042 289.713 434.176C289.713 430.805 293.084 428.895 298.421 428.895C304.209 428.895 309.996 431.311 312.917 432.772L317.187 424.569ZM586.26 419.737C580.473 419.737 576.596 422.658 574.18 426.479V420.692H564.067V466.989H574.18V440.919C574.18 433.221 577.551 428.839 583.844 428.839C585.754 428.839 588.17 429.345 590.137 429.794L593.059 420.242C591.092 419.737 588.227 419.737 586.26 419.737ZM457.033 443.897C457.033 457.887 466.697 468 481.643 468C488.385 468 493.217 466.539 498.049 462.719L493.217 454.516C489.34 457.437 485.519 458.842 481.137 458.842C472.934 458.842 467.147 453.055 467.147 443.897C467.147 435.188 472.934 429.401 481.137 428.951C485.463 428.951 489.34 430.412 493.217 433.278L498.049 425.074C493.217 421.198 488.385 419.793 481.643 419.793C466.697 419.737 457.033 429.906 457.033 443.897ZM550.582 443.897V420.748H540.469V426.535C537.098 422.209 532.266 419.793 525.973 419.793C512.938 419.793 502.825 429.906 502.825 443.897C502.825 457.887 512.938 468 525.973 468C532.715 468 537.547 465.584 540.469 461.258V467.045H550.582V443.897ZM513.444 443.897C513.444 435.693 518.725 428.951 527.434 428.951C535.637 428.951 541.424 435.244 541.424 443.897C541.424 452.1 535.637 458.842 527.434 458.842C518.781 458.336 513.444 452.043 513.444 443.897ZM392.42 419.737C378.935 419.737 369.271 429.401 369.271 443.84C369.271 458.336 378.935 467.944 392.926 467.944C399.668 467.944 406.41 466.034 411.748 461.651L406.916 454.403C403.039 457.325 398.207 459.235 393.431 459.235C387.139 459.235 380.902 456.314 379.441 448.167H413.658C413.658 446.706 413.658 445.751 413.658 444.29C414.108 429.401 405.399 419.737 392.42 419.737ZM392.42 428.446C398.713 428.446 403.039 432.322 403.994 439.514H379.891C380.846 433.278 385.172 428.446 392.42 428.446ZM643.682 443.897V402.432H633.568V426.535C630.197 422.209 625.365 419.793 619.073 419.793C606.037 419.793 595.924 429.906 595.924 443.897C595.924 457.887 606.037 468 619.073 468C625.815 468 630.647 465.584 633.568 461.258V467.045H643.682V443.897ZM606.543 443.897C606.543 435.693 611.825 428.951 620.533 428.951C628.736 428.951 634.524 435.244 634.524 443.897C634.524 452.1 628.736 458.842 620.533 458.842C611.825 458.336 606.543 452.043 606.543 443.897ZM267.969 443.897V420.748H257.855V426.535C254.484 422.209 249.652 419.793 243.36 419.793C230.325 419.793 220.211 429.906 220.211 443.897C220.211 457.887 230.325 468 243.36 468C250.102 468 254.934 465.584 257.855 461.258V467.045H267.969V443.897ZM230.381 443.897C230.381 435.693 235.662 428.951 244.371 428.951C252.574 428.951 258.361 435.244 258.361 443.897C258.361 452.1 252.574 458.842 244.371 458.842C235.662 458.336 230.381 452.043 230.381 443.897Z" fill="white"/>
<path d="M465.738 69.1387H313.812V342.088H465.738V69.1387Z" fill="#FF5A00"/>
<path d="M323.926 205.613C323.926 150.158 349.996 100.94 390 69.1387C360.559 45.9902 323.42 32 282.91 32C186.945 32 109.297 109.648 109.297 205.613C109.297 301.578 186.945 379.227 282.91 379.227C323.42 379.227 360.559 365.237 390 342.088C349.94 310.737 323.926 261.069 323.926 205.613Z" fill="#EB001B"/>
<path d="M670.711 205.613C670.711 301.578 593.062 379.227 497.098 379.227C456.588 379.227 419.449 365.237 390.008 342.088C430.518 310.231 456.082 261.069 456.082 205.613C456.082 150.158 430.012 100.94 390.008 69.1387C419.393 45.9902 456.532 32 497.041 32C593.062 32 670.711 110.154 670.711 205.613Z" fill="#F79E1B"/>
</g>
<defs>
<clipPath id="mastercard-clip0_6278_125825">
<rect width="780" height="500" fill="white"/>
</clipPath>
</defs>
  </>
)

const AMEX: React.ReactNode = (
  <>
<rect width="780" height="500" fill="#2557D6"/><path d="m0.253 235.69h37.441l8.442-19.51h18.9l8.42 19.51h73.668v-14.915l6.576 14.98h38.243l6.576-15.202v15.138h183.08l-0.085-32.026h3.542c2.479 0.083 3.204 0.302 3.204 4.226v27.8h94.689v-7.455c7.639 3.92 19.518 7.455 35.148 7.455h39.836l8.525-19.51h18.9l8.337 19.51h76.765v-18.532l11.626 18.532h61.515v-122.51h-60.88v14.468l-8.522-14.468h-62.471v14.468l-7.828-14.468h-84.38c-14.123 0-26.539 1.889-36.569 7.153v-7.153h-58.229v7.153c-6.383-5.426-15.079-7.153-24.75-7.153h-212.74l-14.274 31.641-14.659-31.641h-67.005v14.468l-7.362-14.468h-57.145l-26.539 58.246v64.261h3e-3zm236.34-17.67h-22.464l-0.083-68.794-31.775 68.793h-19.24l-31.858-68.854v68.854h-44.57l-8.42-19.592h-45.627l-8.505 19.592h-23.801l39.241-87.837h32.559l37.269 83.164v-83.164h35.766l28.678 59.587 26.344-59.587h36.485l1e-3 87.838zm-165.9-37.823l-14.998-35.017-14.915 35.017h29.913zm255.3 37.821h-73.203v-87.837h73.203v18.291h-51.289v15.833h50.06v18.005h-50.061v17.542h51.289l1e-3 18.166zm103.16-64.18c0 14.004-9.755 21.24-15.439 23.412 4.794 1.748 8.891 4.838 10.84 7.397 3.094 4.369 3.628 8.271 3.628 16.116v17.255h-22.104l-0.083-11.077c0-5.285 0.528-12.886-3.458-17.112-3.202-3.09-8.083-3.76-15.973-3.76h-23.523v31.95h-21.914v-87.838h50.401c11.199 0 19.451 0.283 26.535 4.207 6.933 3.924 11.09 9.652 11.09 19.45zm-27.699 13.042c-3.013 1.752-6.573 1.81-10.841 1.81h-26.62v-19.51h26.982c3.818 0 7.804 0.164 10.393 1.584 2.842 1.28 4.601 4.003 4.601 7.765 0 3.84-1.674 6.929-4.515 8.351zm62.844 51.138h-22.358v-87.837h22.358v87.837zm259.56 0h-31.053l-41.535-65.927v65.927h-44.628l-8.527-19.592h-45.521l-8.271 19.592h-25.648c-10.649 0-24.138-2.257-31.773-9.715-7.701-7.458-11.708-17.56-11.708-33.533 0-13.027 2.395-24.936 11.812-34.347 7.085-7.01 18.18-10.242 33.28-10.242h21.215v18.821h-20.771c-7.997 0-12.514 1.14-16.862 5.203-3.735 3.699-6.298 10.69-6.298 19.897 0 9.41 1.951 16.196 6.023 20.628 3.373 3.476 9.506 4.53 15.272 4.53h9.842l30.884-69.076h32.835l37.102 83.081v-83.08h33.366l38.519 61.174v-61.174h22.445v87.833zm-133.2-37.82l-15.165-35.017-15.081 35.017h30.246zm189.04 178.08c-5.322 7.457-15.694 11.238-29.736 11.238h-42.319v-18.84h42.147c4.181 0 7.106-0.527 8.868-2.175 1.665-1.474 2.605-3.554 2.591-5.729 0-2.561-1.064-4.593-2.677-5.811-1.59-1.342-3.904-1.95-7.722-1.95-20.574-0.67-46.244 0.608-46.244-27.194 0-12.742 8.443-26.156 31.439-26.156h43.649v-17.479h-40.557c-12.237 0-21.129 2.81-27.425 7.174v-7.175h-59.985c-9.595 0-20.854 2.279-26.179 7.175v-7.175h-107.12v7.175c-8.524-5.892-22.908-7.175-29.549-7.175h-70.656v7.175c-6.745-6.258-21.742-7.175-30.886-7.175h-79.077l-18.094 18.764-16.949-18.764h-118.13v122.59h115.9l18.646-19.062 17.565 19.062 71.442 0.061v-28.838h7.021c9.479 0.14 20.66-0.228 30.523-4.312v33.085h58.928v-31.952h2.842c3.628 0 3.985 0.144 3.985 3.615v28.333h179.01c11.364 0 23.244-2.786 29.824-7.845v7.845h56.78c11.815 0 23.354-1.587 32.134-5.649l2e-3 -22.84zm-354.94-47.155c0 24.406-19.005 29.445-38.159 29.445h-27.343v29.469h-42.591l-26.984-29.086-28.042 29.086h-86.802v-87.859h88.135l26.961 28.799 27.875-28.799h70.021c17.389 0 36.929 4.613 36.929 28.945zm-174.22 40.434h-53.878v-17.48h48.11v-17.926h-48.11v-15.974h54.939l23.969 25.604-25.03 25.776zm86.81 10.06l-33.644-35.789 33.644-34.65v70.439zm49.757-39.066h-28.318v-22.374h28.572c7.912 0 13.404 3.09 13.404 10.772 0 7.599-5.238 11.602-13.658 11.602zm148.36-40.373h73.138v18.17h-51.315v15.973h50.062v17.926h-50.062v17.48l51.314 0.08v18.23h-73.139l2e-3 -87.859zm-28.119 47.029c4.878 1.725 8.865 4.816 10.734 7.375 3.095 4.291 3.542 8.294 3.631 16.037v17.418h-22.002v-10.992c0-5.286 0.531-13.112-3.542-17.198-3.201-3.147-8.083-3.899-16.076-3.899h-23.42v32.09h-22.02v-87.859h50.594c11.093 0 19.173 0.47 26.366 4.146 6.915 4.004 11.266 9.487 11.266 19.511-1e-3 14.022-9.764 21.178-15.531 23.371zm-12.385-11.107c-2.932 1.667-6.556 1.811-10.818 1.811h-26.622v-19.732h26.982c3.902 0 7.807 0.08 10.458 1.587 2.84 1.423 4.538 4.146 4.538 7.903 0 3.758-1.699 6.786-4.538 8.431zm197.82 5.597c4.27 4.229 6.554 9.571 6.554 18.613 0 18.9-12.322 27.723-34.425 27.723h-42.68v-18.84h42.51c4.157 0 7.104-0.525 8.95-2.175 1.508-1.358 2.589-3.333 2.589-5.729 0-2.561-1.17-4.592-2.675-5.811-1.675-1.34-3.986-1.949-7.803-1.949-20.493-0.67-46.157 0.609-46.157-27.192 0-12.744 8.355-26.158 31.33-26.158h43.932v18.7h-40.198c-3.984 0-6.575 0.145-8.779 1.587-2.4 1.422-3.29 3.534-3.29 6.319 0 3.314 2.037 5.57 4.795 6.546 2.311 0.77 4.795 0.995 8.526 0.995l11.797 0.306c11.895 0.276 20.061 2.248 25.024 7.065zm86.955-23.52h-39.938c-3.986 0-6.638 0.144-8.867 1.587-2.312 1.423-3.202 3.534-3.202 6.322 0 3.314 1.951 5.568 4.791 6.544 2.312 0.771 4.795 0.996 8.444 0.996l11.878 0.304c11.983 0.284 19.982 2.258 24.86 7.072 0.891 0.67 1.422 1.422 2.033 2.175v-25h1e-3z" fill="#fff"/>
  </>
)

const MERCADO_PAGO: React.ReactNode = (
  <>
<rect width="780" height="500" fill="#00B1EA"/>
{/* El trazo mide 24x16 en su propio sistema y arranca en y=4 (medido con
    getBBox, no a ojo). Se escala a 350 de alto —el 70% de la tarjeta, que
    es la masa visual que tienen Visa y Amex— y se centra: el -12.5 de
    arriba descuenta ese arranque en y=4. */}
<g transform="translate(127.5 -12.5) scale(21.875)">
<path fill="#FFFFFF" d={D_MERCADO_PAGO}/>
</g>
  </>
)

const PAYPAL: React.ReactNode = (
  <>
<rect width="780" height="500" fill="#002991"/>
{/* Recuadro real del trazo 20.36x24 desde x=1.82 (getBBox). Al 70% del alto,
    como las demas; el monograma es alto y estrecho, asi que ocupa menos ancho
    que Mercado Pago aunque midan lo mismo de alto. */}
<g transform="translate(215.01 75) scale(14.5833)">
<path fill="#FFFFFF" d="M15.607 4.653H8.941L6.645 19.251H1.82L4.862 0h7.995c3.754 0 6.375 2.294 6.473 5.513-.648-.478-2.105-.86-3.722-.86m6.57 5.546c0 3.41-3.01 6.853-6.958 6.853h-2.493L11.595 24H6.74l1.845-11.538h3.592c4.208 0 7.346-3.634 7.153-6.949a5.24 5.24 0 0 1 2.848 4.686M9.653 5.546h6.408c.907 0 1.942.222 2.363.541-.195 2.741-2.655 5.483-6.441 5.483H8.714Z"/>
</g>
  </>
)

const APPLE_PAY: React.ReactNode = (
  <>
<rect width="780" height="500" fill="#000000"/>
{/* Recuadro real 24x15.37 desde y=4.32 (getBBox). Al 70% del alto; el -23.33
    descuenta ese arranque. */}
<g transform="translate(116.65 -23.33) scale(22.7788)">
<path fill="#FFFFFF" d="M2.15 4.318a42.16 42.16 0 0 0-.454.003c-.15.005-.303.013-.452.04a1.44 1.44 0 0 0-1.06.772c-.07.138-.114.278-.14.43-.028.148-.037.3-.04.45A10.2 10.2 0 0 0 0 6.222v11.557c0 .07.002.138.003.207.004.15.013.303.04.452.027.15.072.291.142.429a1.436 1.436 0 0 0 .63.63c.138.07.278.115.43.142.148.027.3.036.45.04l.208.003h20.194l.207-.003c.15-.004.303-.013.452-.04.15-.027.291-.071.428-.141a1.432 1.432 0 0 0 .631-.631c.07-.138.115-.278.141-.43.027-.148.036-.3.04-.45.002-.07.003-.138.003-.208l.001-.246V6.221c0-.07-.002-.138-.004-.207a2.995 2.995 0 0 0-.04-.452 1.446 1.446 0 0 0-1.2-1.201 3.022 3.022 0 0 0-.452-.04 10.448 10.448 0 0 0-.453-.003zm0 .512h19.942c.066 0 .131.002.197.003.115.004.25.01.375.032.109.02.2.05.287.094a.927.927 0 0 1 .407.407.997.997 0 0 1 .094.288c.022.123.028.258.031.374.002.065.003.13.003.197v11.552c0 .065 0 .13-.003.196-.003.115-.009.25-.032.375a.927.927 0 0 1-.5.693 1.002 1.002 0 0 1-.286.094 2.598 2.598 0 0 1-.373.032l-.2.003H1.906c-.066 0-.133-.002-.196-.003a2.61 2.61 0 0 1-.375-.032c-.109-.02-.2-.05-.288-.094a.918.918 0 0 1-.406-.407 1.006 1.006 0 0 1-.094-.288 2.531 2.531 0 0 1-.032-.373 9.588 9.588 0 0 1-.002-.197V6.224c0-.065 0-.131.002-.197.004-.114.01-.248.032-.375.02-.108.05-.199.094-.287a.925.925 0 0 1 .407-.406 1.03 1.03 0 0 1 .287-.094c.125-.022.26-.029.375-.032.065-.002.131-.002.196-.003zm4.71 3.7c-.3.016-.668.199-.88.456-.191.22-.36.58-.316.918.338.03.675-.169.888-.418.205-.258.345-.603.308-.955zm2.207.42v5.493h.852v-1.877h1.18c1.078 0 1.835-.739 1.835-1.812 0-1.07-.742-1.805-1.808-1.805zm.852.719h.982c.739 0 1.161.396 1.161 1.089 0 .692-.422 1.092-1.164 1.092h-.979zm-3.154.3c-.45.01-.83.28-1.05.28-.235 0-.593-.264-.981-.257a1.446 1.446 0 0 0-1.23.747c-.527.908-.139 2.255.374 2.995.249.366.549.769.944.754.373-.014.52-.242.973-.242.454 0 .586.242.98.235.41-.007.667-.366.915-.733.286-.417.403-.82.41-.841-.007-.008-.79-.308-.797-1.209-.008-.754.615-1.113.644-1.135-.352-.52-.9-.578-1.09-.593a1.123 1.123 0 0 0-.092-.002zm8.204.397c-.99 0-1.606.533-1.652 1.256h.777c.072-.358.369-.586.845-.586.502 0 .803.266.803.711v.309l-1.097.064c-.951.054-1.488.484-1.488 1.184 0 .72.548 1.207 1.332 1.207.526 0 1.032-.281 1.264-.727h.019v.659h.788v-2.76c0-.803-.62-1.317-1.591-1.317zm1.94.072l1.446 4.009c0 .003-.073.24-.073.247-.125.41-.33.571-.711.571-.069 0-.206 0-.267-.015v.666c.06.011.267.019.335.019.83 0 1.226-.312 1.568-1.283l1.5-4.214h-.868l-1.012 3.259h-.015l-1.013-3.26zm-1.167 2.189v.316c0 .521-.45.917-1.024.917-.442 0-.731-.228-.731-.579 0-.342.278-.56.769-.593z"/>
</g>
  </>
)

const MEDIOS: Medio[] = [
  { clave: "visa", nombre: "Visa", dibujo: VISA },
  { clave: "mastercard", nombre: "Mastercard", dibujo: MASTERCARD },
  { clave: "amex", nombre: "American Express", dibujo: AMEX },
]

/**
 * APPLE PAY Y PAYPAL — solo en botasleon.com.
 *
 * Son las dos formas que el checkout en dolares ofrece ademas de la tarjeta.
 * En Mexico NO van: desde el 2026-12-18 ese mercado se cobra por Mercado Pago
 * Checkout Pro, que trae su propia caja (tarjeta, OXXO, transferencia y saldo)
 * y no pasa ni por Apple Pay ni por PayPal de Shopify.
 *
 * Mismo criterio de dibujo que Mercado Pago: trazo oficial de Simple Icons
 * (CC0; fuentes declaradas paypal.com y developer.apple.com), en blanco sobre
 * el color oficial de cada marca —PayPal #002991, Apple Pay negro— y en
 * tarjeta a sangre como el resto de la fila. El encuadre sale de medir el
 * recuadro real de cada trazo con getBBox y llevarlo al 70% del alto.
 */
const APPLE_PAY_MEDIO: Medio = {
  clave: "applepay",
  nombre: "Apple Pay",
  dibujo: APPLE_PAY,
}

const PAYPAL_MEDIO: Medio = {
  clave: "paypal",
  nombre: "PayPal",
  dibujo: PAYPAL,
}

/**
 * MERCADO PAGO — solo en botasleon.mx, y no por costumbre.
 *
 * Mercado Pago cobra en pesos y no opera una caja en dólares, así que en
 * botasleon.com no habría nada detrás del logo. Anunciar un medio de pago que
 * el checkout no ofrece es la misma clase de mentira que un descuento muerto:
 * el cliente se entera al final, que es de donde no se vuelve.
 *
 * EL DIBUJO ES EL OFICIAL, no uno parecido. Es el trazo de la marca tal como
 * lo publica Simple Icons (CC0, fuente declarada mercadopago.com), pegado sin
 * tocar. La marca sigue siendo de Mercado Pago; aquí se usa para decir que se
 * acepta, que es justo para lo que existe.
 *
 * BLANCO SOBRE EL AZUL #00B1EA, que es el azul oficial. Da 2.48:1 contra el
 * blanco, lo que para TEXTO no pasaría de lejos — pero esto es un logotipo, y
 * la pauta de contraste exime a las marcas justamente porque cambiarles el
 * color las rompe. Además es el tratamiento que usa la propia marca en su
 * app. Las otras tres tarjetas hacen lo mismo: Visa y Amex son marca blanca
 * sobre azul de su propio tono.
 *
 * VA EN TARJETA DE COLOR A SANGRE porque es lo que hace la fila entera —Visa,
 * Mastercard, Amex y el WebP de OXXO rellenan su rectángulo—. Un logo suelto
 * sobre la crema del sitio se vería como un descuido al lado de los otros.
 */
const MERCADO_PAGO_MEDIO: Medio = {
  clave: "mercadopago",
  nombre: "Mercado Pago",
  dibujo: MERCADO_PAGO,
}

/** Pago en efectivo, mexicano: solo se anuncia en botasleon.mx. */
const OXXO: Medio = {
  clave: "oxxo",
  nombre: "OXXO",
  imagen: { src: "/payment-logos/oxxo.webp", ancho: 1280, alto: 649 },
}

export function PaymentIcons({
  className = "",
  texto = "linea",
}: {
  className?: string
  /**
   * "linea": la frase larga que pidio el dueño ("Paga con tarjeta de credito o
   * debito, OXXO, transferencia o saldo de Mercado Pago"). Va donde se decide
   * la compra: la ficha y el carrito.
   *
   * "aceptamos": el rotulo corto de siempre. Se queda en el PIE, que es una
   * lista de enlaces y no el momento de pagar; una frase de dos renglones ahi
   * solo haria ruido.
   */
  texto?: "linea" | "aceptamos"
}) {
  // isMX se resuelve al compilar: en el build de Estados Unidos, OXXO y
  // Mercado Pago ni siquiera llegan al navegador — y al reves con PayPal.
  const medios = isMX
    ? [...MEDIOS, MERCADO_PAGO_MEDIO, OXXO]
    : [...MEDIOS, APPLE_PAY_MEDIO, PAYPAL_MEDIO]

  const llave =
    texto === "aceptamos" ? "pay.aceptamos" : isMX ? "pay.lineaMx" : "pay.lineaUs"

  // La frase larga manda a los logos al renglon de abajo; el rotulo corto cabe
  // al lado. Por eso la direccion del flex depende de la variante y no es fija.
  const esFrase = texto !== "aceptamos"

  return (
    <div
      className={
        esFrase
          ? `flex flex-col items-start gap-1.5 ${className}`
          : `flex flex-wrap items-center gap-x-3 gap-y-1.5 ${className}`
      }
    >
      <span className="nota">
        <T k={llave} />
      </span>
      <ul role="list" className="m-0 flex list-none items-center gap-2 p-0">
        {medios.map((m) => (
          <li key={m.clave} className="flex">
            {m.imagen ? (
              <Image
                src={m.imagen.src}
                alt={m.nombre}
                width={m.imagen.ancho}
                height={m.imagen.alto}
                /* Se pinta a 28px de alto (≈56 de ancho). Sin este `sizes`,
                   Next pedía variantes de hasta 3840px para un logo del tamaño
                   de una uña. */
                sizes="56px"
                className="h-7 w-auto"
              />
            ) : (
              <svg
                viewBox="0 0 780 500"
                role="img"
                aria-label={m.nombre}
                className="h-7 w-auto"
              >
                <title>{m.nombre}</title>
                {m.dibujo}
              </svg>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
