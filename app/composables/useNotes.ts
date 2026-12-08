// Notas de un deal, contacto o empresa. El endpoint es, p. ej., /api/contacts/<id>/notes.

/** Notas de un endpoint, de la más nueva a la más antigua. */
export const useNoteList = (url: MaybeRefOrGetter<string>) =>
  useFetch<Note[]>(() => toValue(url), { default: () => [] })

/** Acciones sobre notas. */
export const useNotes = () => ({
  create: (url: string, content: string) => $fetch(url, { method: 'POST', body: { content } }),
})
