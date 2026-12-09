export default defineMcpTool({
  description: 'Busca empresas por nombre o industria y devuelve sus UUIDs junto con sus contactos (para reutilizar contactId al crear deals)',
  inputSchema: companiesSearchShape,
  async handler({ query, limit }) {
    return jsonResult(await searchCompanies(query, limit))
  },
})
