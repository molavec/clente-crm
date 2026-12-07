export default defineEventHandler(async (event) => {
  const body = await readBodyAs(event, contactSchema)
  setResponseStatus(event, 201)
  return createContact(body)
})
