// Data for the public MCP server (server/mcp.php) and its Server Card. Only used at build time (vite.config.js).
// Read-only, like the in-browser tools in webmcp.js: nothing is ever sent on the visitor's behalf.
import { TEL, TEL2, WA, CORREO, DIRECCION } from '../data/contenido.js'
import { IDIOMAS, PAGINAS } from '../routing/rutas.js'
import { seoDe } from '../seo/meta.js'

const SERVER_INFO = { name: 'soltherra', title: 'Soltherra - Energía solar', version: '1.0.0' }
const DESCRIPTION = 'Read-only information about Soltherra S.A.S., a solar energy company in Cali, Colombia: pages, contact details and a WhatsApp quote link.'
const CAPABILITIES = { tools: { listChanged: false } }

const tool = (name, description, properties = {}) => ({
  name,
  description,
  inputSchema: { type: 'object', properties },
  annotations: { readOnlyHint: true },
})

const TOOLS = [
  tool('get_contact_details', 'Returns the phone numbers, WhatsApp link, email and address of Soltherra S.A.S.'),
  tool('list_pages', 'Lists the pages of soltherra.co (services, projects, about, contact, terms...) with their URL, title and description.', {
    language: { type: 'string', enum: IDIOMAS, description: 'Language of the pages; Spanish (es) by default' },
  }),
  tool('get_whatsapp_quote_link', 'Returns a WhatsApp link with a prefilled message to request a solar energy quote. The person decides whether to open and send it.', {
    service: { type: 'string', description: 'Service of interest, for example "paneles solares"' },
  }),
]

/** Everything server/mcp.php needs. `base` is the domain without a trailing slash. */
export function buildMcpData(base) {
  const pagesIn = (language) =>
    PAGINAS.map((page) => {
      const { ruta, titulo, descripcion } = seoDe(page, language)
      return { url: base + ruta, title: titulo, description: descripcion }
    })
  return {
    serverInfo: SERVER_INFO,
    instructions: DESCRIPTION,
    capabilities: CAPABILITIES,
    tools: TOOLS,
    contact: { phone: TEL, phone2: TEL2, whatsapp: WA, email: CORREO, address: DIRECCION },
    pages: Object.fromEntries(IDIOMAS.map((language) => [language, pagesIn(language)])),
  }
}

/** MCP Server Card (SEP-1649), served at /.well-known/mcp/server-card.json. */
export function buildServerCard(base) {
  return {
    serverInfo: SERVER_INFO,
    description: DESCRIPTION,
    transport: { type: 'streamable-http', endpoint: `${base}/mcp` },
    authentication: { required: false },
    capabilities: CAPABILITIES,
    tools: TOOLS,
  }
}
