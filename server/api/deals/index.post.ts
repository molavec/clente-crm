export default defineEventHandler(async (event) => {
  const body = await readBodyAs(event, createDealSchema)
  // Quien crea el deal desde la UI queda como responsable
  const user = await getCurrentUser(event)
  setResponseStatus(event, 201)
  return createDeal(body, 'ui', user.id)
})
