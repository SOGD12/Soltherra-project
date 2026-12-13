import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { altSocial, datosEmpresa, datosEstructurados, seoDe, tituloNoEncontrada } from '../src/seo/index.js'
import { HREFLANG, IDIOMAS, LOCALE_OG, PAGINAS, rutaDe, versiones } from '../src/routing/rutas.js'
import { DIRECCION, TEL, TEL2, CORREO, FICHA_GOOGLE } from '../src/data/contenido.js'
import { PAGINAS_POR_IDIOMA, aHtml, archivoDe, clave, fechaModificacion, renders } from './shared.js'
import { toMarkdown } from './markdown.js'

export function paginas() {
  let salida = 'dist'
  const poner = (html, patron, valor) => html.replace(patron, (_, antes) => `${antes}${valor}`)
  return {
    name: 'soltherra-paginas',
    apply: 'build',
    configResolved: (config) => {
      salida = config.build.outDir
    },
    closeBundle() {
      // Se parte del index.html ya escrito en disco: ahí Vite ya resolvió las rutas de los srcset
      // (en transformIndexHtml todavía llevan marcadores __VITE_PUBLIC_ASSET__).
      const final = readFileSync(`${salida}/index.html`, 'utf8')
      const inicio = renders[clave('inicio', 'es')]
      if (!final.includes(inicio)) throw new Error('soltherra-paginas: el HTML final no contiene el inicio pre-renderizado')
      const base = final.match(/<link rel="canonical" href="([^"]*?)\/"/)[1]
      const json = (d) => `<script type="application/ld+json">${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`
      mkdirSync(`${salida}/en`, { recursive: true })

      for (const { pagina, idioma } of PAGINAS_POR_IDIOMA) {
        const { titulo, descripcion, ruta } = seoDe(pagina, idioma)
        let html = final.split(inicio).join(renders[clave(pagina, idioma)])
        html = html.replace('<html lang="es-CO">', `<html lang="${HREFLANG[idioma]}">`)
        // El <title> (texto de la pestaña y del resultado en Google) y las metas de título y descripción de cada página e idioma.
        html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${aHtml(titulo)}</title>`)
        html = poner(html, /(<meta (?:name="title"|property="og:title"|name="twitter:title") content=")[^"]*/g, aHtml(titulo))
        html = poner(html, /(<meta (?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*/g, aHtml(descripcion))
        html = poner(html, /(<meta (?:property="og:image:alt"|name="twitter:image:alt") content=")[^"]*/g, aHtml(altSocial(idioma)))
        html = poner(html, /(<meta property="og:locale" content=")[^"]*/, LOCALE_OG[idioma])
        const url = base + ruta
        html = poner(html, /(<meta (?:property="og:url"|name="twitter:url") content=")[^"]*/g, url)
        html = poner(html, /(<link rel="canonical" href=")[^"]*/, url)

        // Versiones de la página en cada idioma (hreflang) y el otro idioma para Open Graph.
        const otro = IDIOMAS.find((i) => i !== idioma)
        const alternas = [
          ...versiones(pagina).map((v) => `<link rel="alternate" hreflang="${v.hreflang}" href="${base}${v.ruta}" />`),
          `<link rel="alternate" hreflang="x-default" href="${base}${rutaDe(pagina, 'es')}" />`,
          `<meta property="og:locale:alternate" content="${LOCALE_OG[otro]}" />`,
        ]
        const archivo = archivoDe(pagina, idioma)
        const alternate = `<link rel="alternate" type="text/markdown" href="${base}/${archivo}.md" />`
        const scripts = [datosEmpresa(base, idioma), ...datosEstructurados(pagina, base, idioma, fechaModificacion())].map(json)
        html = html.replace('</head>', `${alternas.join('\n')}\n${alternate}\n${scripts.join('\n')}\n</head>`)
        writeFileSync(`${salida}/${archivo}.md`, `# ${titulo}\n\n> ${descripcion}\n\nFuente: ${url}\n\n${toMarkdown(renders[clave(pagina, idioma)], base)}\n`)
        // El inicio es index.html; las demás se escriben como servicios.html, trabajos.html, etc. (las del inglés, dentro de en/).
        writeFileSync(`${salida}/${archivo}.html`, html)
      }

      // Página de error: la entrega el servidor con estado 404 (ver ErrorDocument en el .htaccess). Sin indexar y sin canonical.
      let noEncontrada = final.split(inicio).join(renders.noencontrada)
      const tituloError = tituloNoEncontrada('es')
      noEncontrada = noEncontrada.replace(/<title>[^<]*<\/title>/, () => `<title>${aHtml(tituloError)}</title>`)
      noEncontrada = poner(noEncontrada, /(<meta (?:name="title"|property="og:title"|name="twitter:title") content=")[^"]*/g, aHtml(tituloError))
      noEncontrada = noEncontrada.replace(/<meta name="robots" content="[^"]*" \/>/, '<meta name="robots" content="noindex, follow" />')
      noEncontrada = noEncontrada.replace(/\s*<link rel="canonical"[^>]*>/, '').replace(/\s*<meta (?:property="og:url"|name="twitter:url")[^>]*>/g, '')
      writeFileSync(`${salida}/404.html`, noEncontrada)

      const links = (idioma) =>
        PAGINAS.map((pagina) => {
          const { ruta, titulo, descripcion } = seoDe(pagina, idioma)
          return `- [${titulo}](${base}${ruta}): ${descripcion}`
        })
      writeFileSync(
        `${salida}/llms.txt`,
        `# Soltherra S.A.S.

> Empresa de energía solar con sede en Cali, Colombia, que instala en todo el país: diseño, instalación y mantenimiento de sistemas solares fotovoltaicos y solares térmicos, climatización solar de piscinas y puntos de carga para vehículos eléctricos, para hogares, empresas e instituciones.

## Páginas

${links('es').join('\n')}

## Pages in English

${links('en').join('\n')}

## Contacto

- WhatsApp: ${TEL}
- Teléfono: ${TEL2}
- Correo: ${CORREO}
- Horario: lunes a viernes 7:00-17:00, sábado 8:00-16:00, domingo cerrado
- Ficha de Google: ${FICHA_GOOGLE}
- Dirección: ${DIRECCION}, Valle del Cauca, Colombia

## Más

- [Sitemap](${base}/sitemap.xml)
- Servidor MCP (solo lectura): ${base}/mcp (ficha: ${base}/.well-known/mcp/server-card.json)
- Cada página tiene versión en Markdown: pídela con la cabecera "Accept: text/markdown" o añade .md a la ruta (inicio: ${base}/index.md; inglés: ${base}/en/index.md).
- Uso del contenido: ver Content-Signal en robots.txt.
`,
      )
    },
  }
}
