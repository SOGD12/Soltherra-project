import { PAGINAS_POR_IDIOMA, fechaModificacion } from './shared.js'
import { DOMINIO_POR_DEFECTO } from '../src/seo/meta.js'
import { rutaDe, versiones } from '../src/routing/rutas.js'
import TRABAJOS from '../src/data/imagenes/trabajos.json' with { type: 'json' }

// SEO que depende del dominio: canonical, sitemap.xml y robots.txt. El dominio sale de VITE_SITE_URL
// (ej. https://soltherra.co en .env.production); si no existe se usa https://soltherra.co, que ya está en index.html.
export function seo(siteUrl) {
  const base = (siteUrl || DOMINIO_POR_DEFECTO).replace(/\/$/, '')
  return {
    name: 'soltherra-seo',
    transformIndexHtml(html) {
      return html
        .replaceAll(DOMINIO_POR_DEFECTO, base)
        .replace('<link rel="icon"', `<link rel="canonical" href="${base}/" />\n    <link rel="icon"`)
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\nContent-Signal: search=yes, ai-input=yes, ai-train=no\n\nSitemap: ${base}/sitemap.xml\n`,
      })
      const lastmod = fechaModificacion()
      // Cada URL lleva sus versiones en los dos idiomas (hreflang) y x-default, que es el español.
      const urls = PAGINAS_POR_IDIOMA.map(({ pagina, idioma }) => {
        const alternas = [
          ...versiones(pagina).map((v) => `<xhtml:link rel="alternate" hreflang="${v.hreflang}" href="${base}${v.ruta}"/>`),
          `<xhtml:link rel="alternate" hreflang="x-default" href="${base}${rutaDe(pagina, 'es')}"/>`,
        ]
        const fotos = pagina === 'trabajos' ? TRABAJOS.map((w) => `<image:image><image:loc>${base}${w.foto}</image:loc></image:image>`).join('') : ''
        return `  <url><loc>${base}${rutaDe(pagina, idioma)}</loc><lastmod>${lastmod}</lastmod>${alternas.join('')}${fotos}</url>`
      })
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`,
      })
    },
  }
}
