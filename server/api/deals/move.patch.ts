export default defineEventHandler(async (event) => {
  const body = await readBodyAs(event, moveDealSchema)
  return moveDeal(body, 'ui')
})
