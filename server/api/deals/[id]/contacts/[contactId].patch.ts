/** Marca al contacto como principal del deal: body { isPrimary: true }. */
export default defineEventHandler(async (event) => {
  const { id, contactId } = routeParamsAs(event, dealContactParamsSchema)
  await readBodyAs(event, setPrimarySchema)
  await setPrimaryDealContact(id, contactId)
  return getDeal(id)
})
