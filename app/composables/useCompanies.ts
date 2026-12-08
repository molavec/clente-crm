// Empresas: listado, ficha y acciones.

/** Listado de empresas (con cantidad de contactos y deals). */
export const useCompanyList = (options: LoadOptions = {}) =>
  useFetch<CompanyRow[]>('/api/companies', { ...options, default: () => [] })

/** Ficha de una empresa (con sus contactos y deals). */
export const useCompany = (id: MaybeRefOrGetter<string>) =>
  useFetch<CompanyDetail>(() => `/api/companies/${toValue(id)}`)

/** Acciones sobre empresas. */
export const useCompanies = () => ({
  create: (body: Payload) => $fetch<Company>('/api/companies', { method: 'POST', body }),
  update: (id: string, body: Payload) => $fetch(`/api/companies/${id}` as string, { method: 'PATCH', body }),
  remove: (id: string) => $fetch(`/api/companies/${id}` as string, { method: 'DELETE' }),
})
