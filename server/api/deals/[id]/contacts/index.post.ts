/** Suma un contacto al deal (el primero queda como principal). */
export default defineEventHandler(async (event) => {
  const { id } = routeParamsAs(event, idParamSchema)
  const { contactId } = await readBodyAs(event, addDealContactSchema)
  await addDealContact(id, contactId)
  setResponseStatus(event, 201)
  return getDeal(id)
})
