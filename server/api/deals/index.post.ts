export default defineEventHandler(async (event) => {
  const body = await readBodyAs(event, createDealSchema)
  setResponseStatus(event, 201)
  return createDeal(body, 'ui')
})
