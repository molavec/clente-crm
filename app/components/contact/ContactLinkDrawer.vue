<script setup lang="ts">
/**
 * Drawer para vincular contactos a una empresa o a un deal: arriba el formulario
 * para crear uno nuevo; abajo todos los contactos, filtrados por lo que se va
 * escribiendo. Se puede guardar el nuevo o elegir uno existente de la lista.
 * - Empresa: el contacto pasa a pertenecer a ella (si era de otra, se confirma).
 * - Deal: el contacto se suma a los participantes; uno nuevo toma la empresa
 *   del contacto principal del deal.
 */

// #############
// Composables
// #############
const toast = useToast()
const { confirm } = useConfirm()
const contactsApi = useContacts()
const deals = useDeals()

// #############
// Constantes
// #############
export type ContactLinkTarget =
  | { type: 'company', id: string, name: string }
  | { type: 'deal', id: string, name: string, companyId: string | null, linkedContactIds: string[] }

// #############
// Props & emits
// #############
const props = defineProps<{ open: boolean, target: ContactLinkTarget }>()
const emit = defineEmits<{ close: [], linked: [] }>()

// #############
// Estado reactivo
// #############
const form = reactive({ name: '', email: '', phone: '' })
const saving = ref(false)
const nameInput = ref<HTMLInputElement>()

// #############
// Carga de datos
// #############
const { data: contacts, pending, execute } = useContactList({ immediate: false, server: false })

// #############
// Computed
// #############
// Cada campo escrito acota la lista: nombre por palabras (sin tildes), email por "contiene", teléfono sin espacios
const results = computed(() => {
  const email = form.email.trim().toLowerCase()
  const phone = norm(form.phone)
  return contacts.value.filter((c) =>
    matchesSearch(form.name, [c.name])
    && (!email || c.emails.some((e) => e.value.toLowerCase().includes(email)))
    && (!phone || c.phones.some((p) => norm(p.value).includes(phone))),
  )
})

// #############
// Watchers
// #############
// Al abrir: limpia el formulario, recarga la lista y enfoca el nombre
watch(() => props.open, async (open) => {
  if (!open) return
  Object.assign(form, { name: '', email: '', phone: '' })
  execute()
  await nextTick()
  nameInput.value?.focus()
})

// #############
// Funciones
// #############
const isLinked = (c: ContactRow) => props.target.type === 'company'
  ? c.company?.id === props.target.id
  : props.target.linkedContactIds.includes(c.id)

const norm = (v: string | null | undefined) => (v ?? '').toLowerCase().replace(/\s+/g, '')

// #############
// Event handlers
// #############
const create = async () => {
  if (!form.name.trim() || saving.value) return
  saving.value = true
  try {
    const contact = await contactsApi.create({
      ...splitFullName(form.name),
      emails: [{ value: form.email, label: DEFAULT_LABEL.email }],
      phones: [{ value: form.phone, label: DEFAULT_LABEL.phone }],
      companyId: props.target.type === 'company' ? props.target.id : props.target.companyId,
    })
    if (props.target.type === 'deal') await deals.addContact(props.target.id, contact.id)
    toast.success(`Contacto "${contact.name}" creado`)
    emit('linked')
    emit('close')
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo crear el contacto'))
  } finally {
    saving.value = false
  }
}

const link = async (contact: ContactRow) => {
  const target = props.target
  if (saving.value) return
  if (target.type === 'company' && contact.company) {
    const ok = await confirm({
      title: `¿Mover a ${contact.name}?`,
      message: `Dejará de pertenecer a ${contact.company.name} y pasará a ${target.name}.`,
      confirmLabel: 'Mover',
    })
    if (!ok) return
  }
  saving.value = true
  try {
    if (target.type === 'company') {
      await contactsApi.update(contact.id, { companyId: target.id })
    } else {
      await deals.addContact(target.id, contact.id)
    }
    toast.success(`${contact.name} vinculado a ${target.name}`)
    emit('linked')
    emit('close')
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo vincular el contacto'))
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <AppLinkDrawer
    :open="open"
    :title="target.type === 'deal' ? 'Agregar contacto al deal' : 'Vincular contacto'"
    :eyebrow="target.name"
    :items="results"
    :is-linked="isLinked"
    :pending="pending"
    :saving="saving"
    :can-save="!!form.name.trim()"
    loading-text="Cargando contactos…"
    empty-text="Ningún contacto coincide. Guarda el nuevo con el formulario de arriba."
    @close="emit('close')"
    @save="create"
    @pick="link"
  >
    <!-- Nuevo contacto: lo escrito también filtra la lista -->
    <template #form>
      <label class="flex flex-col gap-1">
        <span class="text-sm opacity-70">Nombre completo *</span>
        <input ref="nameInput" v-model="form.name" class="input w-full" required maxlength="200" placeholder="Nombre y apellidos">
      </label>
      <div class="grid grid-cols-2 gap-3">
        <label class="flex flex-col gap-1">
          <span class="text-sm opacity-70">Email</span>
          <input v-model="form.email" type="email" class="input w-full" maxlength="320">
        </label>
        <label class="flex flex-col gap-1">
          <span class="text-sm opacity-70">Teléfono</span>
          <input v-model="form.phone" type="tel" class="input w-full" maxlength="50">
        </label>
      </div>
    </template>

    <template #item="{ item: contact }">
      <p class="font-medium">{{ contact.name }}</p>
      <p class="text-xs opacity-60 truncate">
        {{ [contact.email, contact.phone].filter(Boolean).join(' · ') || 'Sin datos de contacto' }}
      </p>
      <p v-if="contact.company" class="text-xs opacity-60 truncate">{{ contact.company.name }}</p>
    </template>
  </AppLinkDrawer>
</template>
