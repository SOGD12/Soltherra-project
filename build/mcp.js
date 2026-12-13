import { readFileSync } from 'node:fs'
import { DOMINIO_POR_DEFECTO } from '../src/seo/meta.js'
import { buildMcpData, buildServerCard } from '../src/mcp/data.js'

// MCP: the endpoint (dist/mcp.php) and its Server Card come from the same data (src/mcp/data.js), so they cannot drift apart.
export function mcp(siteUrl) {
  const base = (siteUrl || DOMINIO_POR_DEFECTO).replace(/\/$/, '')
  return {
    name: 'soltherra-mcp',
    apply: 'build',
    generateBundle() {
      const data = JSON.stringify(buildMcpData(base))
      const php = readFileSync(new URL('../src/mcp/server.php', import.meta.url), 'utf8')
      this.emitFile({ type: 'asset', fileName: 'mcp.php', source: php.replace('__MCP_DATA__', () => data) })
      this.emitFile({ type: 'asset', fileName: '.well-known/mcp/server-card.json', source: `${JSON.stringify(buildServerCard(base), null, 2)}\n` })
    },
  }
}
