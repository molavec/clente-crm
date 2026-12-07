export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, moveDealSchema.parse)
  return moveDeal(body, 'ui')
})
