export default defineEventHandler(async (event) => {
  const { id } = routeParamsAs(event, idParamSchema)
  return listNotes({ type: 'contact', id })
})
