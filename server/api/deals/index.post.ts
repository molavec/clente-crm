export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, createDealSchema.parse)
  setResponseStatus(event, 201)
  return createDeal(body, 'ui')
})
