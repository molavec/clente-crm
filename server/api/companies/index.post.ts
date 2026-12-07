export default defineEventHandler(async (event) => {
  const body = await readBodyAs(event, companySchema)
  setResponseStatus(event, 201)
  return createCompany(body)
})
