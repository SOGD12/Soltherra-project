// Título, descripción y ruta de cada página, en español e inglés. Los usan el pre-renderizado (build/) y el cambio
// de página en el navegador (aplicarSeo). Los datos estructurados (JSON-LD) viven aparte, en schema.js, solo para el build.
import es from '../languages/es/global.json' with { type: 'json' }
import en from '../languages/en/global.json' with { type: 'json' }
import { LOCALE_OG, PAGINAS, rutaDe, versiones } from '../routing/rutas.js'

export const DOMINIO_POR_DEFECTO = 'https://soltherra.co'

const TEXTOS = { es, en }

// Los textos viven en languages/<idioma>/global.json (sección "seo"); las rutas, en rutas.js.
// SEO es el español (sitemap, llms.txt y el HTML de la raíz); seoDe(pagina, idioma) sirve cualquier idioma.
export const seoDe = (pagina, idioma = 'es') => ({
  ruta: rutaDe(pagina, idioma),
  titulo: TEXTOS[idioma].seo[pagina].title,
  descripcion: TEXTOS[idioma].seo[pagina].description,
})

export const SEO = Object.fromEntries(PAGINAS.map((pagina) => [pagina, seoDe(pagina, 'es')]))

/** Texto alternativo de la imagen que se muestra al compartir el sitio (og:image:alt), en el idioma pedido. */
export const altSocial = (idioma) => TEXTOS[idioma].seo['social-alt']

/** Página 404: título en el idioma pedido (la entrega el servidor con estado 404 y sin indexar). */
export const tituloNoEncontrada = (idioma) => TEXTOS[idioma].seo.noencontrada.title

/** Actualiza título, descripción, canonical, hreflang y vista previa para social al cambiar de página o de idioma sin recargar. */
export function aplicarSeo(pagina, idioma) {
  if (!SEO[pagina]) {
    document.title = tituloNoEncontrada(idioma)
    return
  }
  const { titulo, descripcion, ruta } = seoDe(pagina, idioma)
  const canonical = document.querySelector('link[rel="canonical"]')
  const url = canonical ? new URL(ruta, canonical.href).href : null
  const poner = (selector, valor) => document.querySelector(selector)?.setAttribute('content', valor)
  document.title = titulo
  poner('meta[name="title"]', titulo)
  poner('meta[name="description"]', descripcion)
  poner('meta[property="og:title"]', titulo)
  poner('meta[property="og:description"]', descripcion)
  poner('meta[name="twitter:title"]', titulo)
  poner('meta[name="twitter:description"]', descripcion)
  poner('meta[property="og:locale"]', LOCALE_OG[idioma])
  poner('meta[property="og:image:alt"]', altSocial(idioma))
  poner('meta[name="twitter:image:alt"]', altSocial(idioma))
  if (url) {
    canonical.setAttribute('href', url)
    poner('meta[property="og:url"]', url)
    poner('meta[name="twitter:url"]', url)
    // Las versiones de la página en cada idioma (hreflang) y x-default (el español).
    for (const v of versiones(pagina)) {
      document.querySelector(`link[rel="alternate"][hreflang="${v.hreflang}"]`)?.setAttribute('href', new URL(v.ruta, canonical.href).href)
    }
    document.querySelector('link[rel="alternate"][hreflang="x-default"]')?.setAttribute('href', new URL(rutaDe(pagina, 'es'), canonical.href).href)
  }
}

// Páginas que muestran la guía (texto + preguntas frecuentes, Guia.jsx). Para activarla en otra, añade su nombre aquí
// (ej. 'inicio') tras revisar guide.<página>. Las páginas por tema (PAGINAS_TEMA) traen sus textos en landing.<clave>.
export const GUIAS_ACTIVAS = ['servicios']
