export default defineEventHandler(async (event) => {
  const { id } = routeParamsAs(event, idParamSchema)
  const input = await readBodyAs(event, viewUpdateSchema)
  const user = await getCurrentUser(event)
  return updateView(user.id, id, input)
})
