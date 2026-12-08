// Contactos: listado, ficha y acciones.

/** Listado de contactos (con empresa y cantidad de deals). */
export const useContactList = (options: LoadOptions = {}) =>
  useFetch<ContactRow[]>('/api/contacts', { ...options, default: () => [] })

/** Ficha de un contacto (con sus deals). */
export const useContact = (id: MaybeRefOrGetter<string>) =>
  useFetch<ContactDetail>(() => `/api/contacts/${toValue(id)}`)

/** Acciones sobre contactos. */
export const useContacts = () => ({
  create: (body: Payload) => $fetch<Contact>('/api/contacts', { method: 'POST', body }),
  update: (id: string, body: Payload) => $fetch(`/api/contacts/${id}` as string, { method: 'PATCH', body }),
  remove: (id: string) => $fetch(`/api/contacts/${id}` as string, { method: 'DELETE' }),
})
