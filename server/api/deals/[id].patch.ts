export default defineEventHandler(async (event) => {
  const { id } = routeParamsAs(event, idParamSchema)
  const body = await readBodyAs(event, dealUpdateSchema)
  return updateDeal(id, body)
})
