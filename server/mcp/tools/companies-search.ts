import { z } from 'zod'

export default defineMcpTool({
  description: 'Busca empresas por nombre o industria y devuelve sus UUIDs junto con sus contactos (para reutilizar contactId al crear deals)',
  inputSchema: {
    query: z.string().trim().min(1).describe('Texto a buscar en el nombre o la industria de la empresa'),
    limit: z.number().int().min(1).max(100).optional().describe('Máximo de resultados (por defecto 20)'),
  },
  async handler({ query, limit }) {
    const results = await searchCompanies(query, limit)
    return {
      content: [{ type: 'text', text: JSON.stringify(results, null, 2) }],
    }
  },
})
