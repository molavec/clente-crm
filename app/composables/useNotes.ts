// Notas de un deal, contacto o empresa (/api/<recurso>/<id>/notes).

/** Recurso dueño de las notas, como aparece en la URL de la API. */
export type NoteResource = 'deals' | 'contacts' | 'companies'

const notesUrl = (resource: NoteResource, id: string) => `/api/${resource}/${id}/notes`

/** Notas de un deal, contacto o empresa, de la más nueva a la más antigua. */
export const useNoteList = (resource: MaybeRefOrGetter<NoteResource>, id: MaybeRefOrGetter<string>) =>
  useFetch<Note[]>(() => notesUrl(toValue(resource), toValue(id)), { default: () => [] })

/** Acciones sobre notas. */
export const useNotes = () => ({
  create: (resource: NoteResource, id: string, content: string, attachmentIds: string[] = []) =>
    $fetch(notesUrl(resource, id), { method: 'POST', body: { content, attachmentIds } }),
  /** Edita el texto; el servidor anota quién la editó. */
  update: (noteId: string, content: string) =>
    $fetch<Note>(`/api/notes/${noteId}`, { method: 'PATCH', body: { content } }),
})
