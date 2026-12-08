/** Quita un contacto del deal; si era el principal, asciende al siguiente. */
export default defineEventHandler(async (event) => {
  const { id, contactId } = routeParamsAs(event, dealContactParamsSchema)
  await removeDealContact(id, contactId)
  return getDeal(id)
})
