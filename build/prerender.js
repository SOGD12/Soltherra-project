import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { PAGINAS_POR_IDIOMA, clave, renders } from './shared.js'

// Pre-renderiza cada página al compilar, en español e inglés: el HTML ya trae títulos y textos, sin esperar al JavaScript.
// Buscadores y vistas previas de redes lo leen directo; en el navegador React lo hidrata (ver src/main.jsx).
// index.html lleva el inicio; las demás páginas se escriben como servicios.html, trabajos.html, etc. y las del inglés
// en en/ (en/index.html, en/services.html...). El .htaccess que genera cabeceras() hace que /servicios y /en/services
// sirvan esos archivos, cada uno con su propio título, descripción y canonical. 404.html es la página de error.
export function prerender() {
  return {
    name: 'soltherra-prerender',
    apply: 'build',
    transformIndexHtml: {
      order: 'pre',
      async handler(html) {
        const servidor = await createServer({
          configFile: false,
          plugins: [react()],
          server: { middlewareMode: true },
          appType: 'custom',
          logLevel: 'error',
        })
        try {
          const { render } = await servidor.ssrLoadModule('/src/entry-server.jsx')
          for (const { pagina, idioma } of PAGINAS_POR_IDIOMA) renders[clave(pagina, idioma)] = render(pagina, idioma)
          renders.noencontrada = render('noencontrada', 'es')
        } finally {
          await servidor.close()
        }
        return html.replace('<div id="root"></div>', `<div id="root">${renders[clave('inicio', 'es')]}</div>`)
      },
    },
  }
}
