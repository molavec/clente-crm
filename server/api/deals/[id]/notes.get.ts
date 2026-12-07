export default defineEventHandler(async (event) => {
  const { id } = routeParamsAs(event, idParamSchema)
  return listNotes({ type: 'deal', id })
})
