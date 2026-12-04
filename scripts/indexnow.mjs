// Avisa a Bing (y demás buscadores con IndexNow) de las páginas del sitio. Ejecutar DESPUÉS de publicar:  node scripts/indexnow.mjs
import { readFileSync } from 'node:fs'

const CLAVE = '5a6ffee862969e2e7840e5accb501659' // la misma que sirve public/5a6ffee862969e2e7840e5accb501659.txt
const sitemap = readFileSync(new URL('../dist/sitemap.xml', import.meta.url), 'utf8')
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
const respuesta = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: 'soltherra.co', key: CLAVE, keyLocation: `https://soltherra.co/${CLAVE}.txt`, urlList }),
})
console.log(respuesta.status, respuesta.statusText, `(${urlList.length} URLs)`)
