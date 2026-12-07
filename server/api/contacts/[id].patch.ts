export default defineEventHandler(async (event) => {
  const { id } = routeParamsAs(event, idParamSchema)
  const body = await readBodyAs(event, contactUpdateSchema)
  return updateContact(id, body)
})
