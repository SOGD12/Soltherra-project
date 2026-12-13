import { createHash } from 'node:crypto'

// Cabeceras de seguridad: esta es la fuente única. Se usan para tres cosas:
//  - Al compilar se escribe dist/.htaccess (Hostinger / LiteSpeed) con estas cabeceras, la caché y las rutas limpias.
//  - `vite preview` las envía igual que producción, así la CSP se puede probar en local.
//  - Se comprueba que cada script en línea de index.html tenga su hash en la CSP; si alguien edita
//    ese script sin actualizar el hash, el navegador lo bloquearía en producción y el build avisa antes.
const CABECERAS = {
  'Content-Security-Policy':
    // Google Tag Manager + Google Analytics 4 (solo se cargan con consentimiento, ver src/analitica.js).
    "default-src 'self'; script-src 'self' 'sha256-Du+OJKJSbdUgz5nrHeWWINvez6XKDDU/tyj/5c2uvwo=' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com; font-src 'self' data:; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com; frame-src https://www.google.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests",
  'Strict-Transport-Security': 'max-age=63072000',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
}

// Al recargar /servicios el servidor busca un archivo "servicios" que no existe y daba 404.
// Con estas reglas sirve servicios.html (pre-renderizada) y cualquier otra ruta cae en index.html.
const htaccess = () => `# Generado por build/headers.js al compilar: no editar a mano.
Options -MultiViews
DirectoryIndex index.html

<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /

  # Una sola versión del sitio: http -> https. Si un proxy o CDN termina el HTTPS, avisa con X-Forwarded-Proto (evita un bucle de redirecciones).
  RewriteCond %{HTTPS} off
  RewriteCond %{HTTP:X-Forwarded-Proto} !https [NC]
  RewriteRule ^ https://soltherra.co%{REQUEST_URI} [R=301,L]

  # Una sola versión del sitio: www -> sin www
  RewriteCond %{HTTP_HOST} ^www\\.soltherra\\.co$ [NC]
  RewriteRule ^ https://soltherra.co%{REQUEST_URI} [R=301,L]

  # Inicio duplicado: /home, /home.html y /index.html -> /  (en inglés: /en/index.html -> /en/)
  RewriteRule ^home(\\.html)?/?$ / [R=301,L]
  RewriteCond %{THE_REQUEST} \\s/index\\.html[\\s?]
  RewriteRule ^ / [R=301,L]
  RewriteCond %{THE_REQUEST} \\s/en/index\\.html[\\s?]
  RewriteRule ^ /en/ [R=301,L]

  # Old address of the terms page
  RewriteRule ^terminos(\\.html|\\.md)?/?$ /terms [R=301,L]

  # MCP server (see server/mcp.php); the card that announces it is /.well-known/mcp/server-card.json
  RewriteRule ^mcp/?$ mcp.php [L]

  # /servicios.html -> /servicios
  RewriteCond %{THE_REQUEST} \\s/([^.?\\s]+)\\.html[\\s?]
  RewriteRule ^ /%1 [R=301,L]

  # Barra final: /servicios/ -> /servicios
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule ^(.+)/$ /$1 [R=301,L]

  # Agentes: con "Accept: text/markdown" se sirve la versión en Markdown de la página
  RewriteCond %{HTTP:Accept} text/markdown [NC]
  RewriteRule ^$ index.md [L]
  RewriteCond %{HTTP:Accept} text/markdown [NC]
  RewriteCond %{DOCUMENT_ROOT}/$1.md -f
  RewriteRule ^([^./]+)$ $1.md [L]
  RewriteCond %{HTTP:Accept} text/markdown [NC]
  RewriteRule ^en/?$ en/index.md [L]
  RewriteCond %{HTTP:Accept} text/markdown [NC]
  RewriteCond %{DOCUMENT_ROOT}/en/$1.md -f
  RewriteRule ^en/([^./]+)$ en/$1.md [L]

  # Rutas limpias: /servicios -> servicios.html y /en/services -> en/services.html (/en/ sirve en/index.html por sí solo)
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{DOCUMENT_ROOT}/$1.html -f
  RewriteRule ^([^./]+)$ $1.html [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{DOCUMENT_ROOT}/en/$1.html -f
  RewriteRule ^en/([^./]+)$ en/$1.html [L]

</IfModule>

# Cualquier otra ruta: la página de error (404.html) con estado 404, sin indexar (no un 200 falso para /wp-admin, /.env, etc.)
ErrorDocument 404 /404.html

<IfModule mod_headers.c>
${Object.entries(CABECERAS)
  .map(([clave, valor]) => `  Header always set ${clave} "${valor}"`)
  .join('\n')}

  # RFC 8288: recursos para agentes. El HTML y el Markdown cambian según la cabecera Accept.
  # (La versión en Markdown de cada página va en su <link rel="alternate">, no en una cabecera global.)
  Header always set Link "</llms.txt>; rel=describedby, </sitemap.xml>; rel=sitemap"
  Header append Vary Accept

  SetEnvIf Request_URI "^/assets/" CACHE_LARGA
  SetEnvIf Request_URI "^/(img|video)/" CACHE_MEDIA
  SetEnvIf Request_URI "^/(favicon\\.ico|icon-192\\.png|apple-touch-icon\\.png|og\\.webp|og-logo\\.png|icons\\.svg|robots\\.txt|sitemap\\.xml|llms\\.txt)$" CACHE_CORTA
  Header set Cache-Control "public, max-age=31536000, immutable" env=CACHE_LARGA
  Header set Cache-Control "public, max-age=2592000, stale-while-revalidate=86400" env=CACHE_MEDIA
  Header set Cache-Control "public, max-age=86400" env=CACHE_CORTA

  # El HTML se revalida siempre: tras cada despliegue apunta a los /assets/ nuevos (con hash) y nunca a los borrados.
  AddType "text/markdown; charset=utf-8" .md
  AddType "text/plain; charset=utf-8" .txt
  <FilesMatch "\\.(html|md)$">
    Header set Cache-Control "no-cache"
  </FilesMatch>

  # Browser-based agents read the MCP Server Card from other origins
  <FilesMatch "^server-card\\.json$">
    Header set Access-Control-Allow-Origin "*"
    Header set Cache-Control "public, max-age=3600"
  </FilesMatch>
</IfModule>
`

export function cabeceras() {
  return {
    name: 'soltherra-cabeceras',
    config: () => ({ preview: { headers: CABECERAS } }),
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: '.htaccess', source: htaccess() })
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (ctx.server) return html
        for (const [, js] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
          const hash = `'sha256-${createHash('sha256').update(js).digest('base64')}'`
          if (!CABECERAS['Content-Security-Policy'].includes(hash)) {
            throw new Error(`El script en línea de index.html cambió: actualiza su hash en la CSP (CABECERAS en build/headers.js) a ${hash}`)
          }
        }
        return html
      },
    },
  }
}
