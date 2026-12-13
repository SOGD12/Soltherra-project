// Helpers shared by the build plugins.
import { execSync } from 'node:child_process'
import { IDIOMAS, PAGINAS, slugDe } from '../src/routing/rutas.js'


// Una entrada por página e idioma: [{ pagina, idioma }, ...] en el orden de PAGINAS (el inicio en español, primero).
export const PAGINAS_POR_IDIOMA = IDIOMAS.flatMap((idioma) => PAGINAS.map((pagina) => ({ pagina, idioma })))
export const clave = (pagina, idioma) => `${idioma}:${pagina}`
// Texto seguro dentro de un atributo HTML o de un <title>.
export const aHtml = (texto) => texto.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
// Nombre del archivo (sin extensión) de cada página: servicios, en/services... y el inicio es index / en/index.
export const archivoDe = (pagina, idioma) => `${idioma === 'en' ? 'en/' : ''}${slugDe(pagina, idioma) || 'index'}`


// Fecha de la última modificación (AAAA-MM-DD): la del último commit, que cambia solo cuando el sitio cambia; sin git, la del build.
// La usan el sitemap (lastmod) y el JSON-LD de cada página (dateModified), para que los dos digan lo mismo.
export function fechaModificacion() {
  const hoy = new Date().toISOString().slice(0, 10)
  try {
    return execSync('git log -1 --format=%cs', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || hoy
  } catch {
    return hoy
  }
}


// Pages pre-rendered by prerender() and read back by paginas(), keyed by clave(pagina, idioma).
export const renders = {}
