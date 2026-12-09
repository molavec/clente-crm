// Correos y teléfonos de un contacto: etiquetas disponibles (clave guardada → texto visible).

export const EMAIL_LABELS = {
  work: 'Trabajo',
  personal: 'Personal',
  other: 'Otro',
} as const

export const PHONE_LABELS = {
  mobile: 'Móvil',
  work: 'Trabajo',
  home: 'Casa',
  other: 'Otro',
} as const

export type ContactValueKind = 'email' | 'phone'

export const CONTACT_LABELS = { email: EMAIL_LABELS, phone: PHONE_LABELS } as const

/** Etiqueta por defecto para un valor nuevo. */
export const DEFAULT_LABEL = { email: 'work', phone: 'mobile' } as const satisfies Record<ContactValueKind, string>

/** Texto visible de una etiqueta; si no se conoce, la clave tal cual. */
export function contactLabel(kind: ContactValueKind, label: string) {
  return (CONTACT_LABELS[kind] as Record<string, string>)[label] ?? label
}

/** Teléfono solo con dígitos y "+", para enlaces tel: y para comparar. */
export function phoneDigits(phone: string | null | undefined) {
  return (phone ?? '').replace(/[^\d+]/g, '')
}

/** Enlace mailto: o tel: de un correo o teléfono. */
export function contactHref(kind: ContactValueKind, value: string) {
  return kind === 'email' ? `mailto:${value}` : `tel:${phoneDigits(value)}`
}
