<script setup lang="ts">
/**
 * Drawer para vincular contactos a una empresa: arriba el formulario para crear
 * uno nuevo; abajo todos los contactos, filtrados por lo que se va escribiendo.
 * Se puede guardar el nuevo o elegir uno existente de la lista.
 */
const props = defineProps<{ open: boolean, companyId: string, companyName: string }>()
const emit = defineEmits<{ close: [], linked: [] }>()

const toast = useToast()
const { confirm } = useConfirm()

const form = reactive({ name: '', email: '', phone: '' })
const saving = ref(false)
const nameInput = ref<HTMLInputElement>()

const { data: contacts, pending, execute } = useFetch<ContactRow[]>('/api/contacts', {
  immediate: false,
  server: false,
  default: () => [],
})

// Al abrir: limpia el formulario, recarga la lista y enfoca el nombre
watch(() => props.open, async (open) => {
  if (!open) return
  Object.assign(form, { name: '', email: '', phone: '' })
  execute()
  await nextTick()
  nameInput.value?.focus()
})

const norm = (v: string | null | undefined) => (v ?? '').toLowerCase().replace(/\s+/g, '')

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

async function create() {
  if (!form.name.trim() || saving.value) return
  saving.value = true
  try {
    const contact = await $fetch<Contact>('/api/contacts', {
      method: 'POST',
      body: {
        ...splitFullName(form.name),
        emails: [{ value: form.email, label: DEFAULT_LABEL.email }],
        phones: [{ value: form.phone, label: DEFAULT_LABEL.phone }],
        companyId: props.companyId,
      },
    })
    toast.success(`Contacto "${contact.name}" creado`)
    emit('linked')
    emit('close')
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo crear el contacto'))
  } finally {
    saving.value = false
  }
}

async function link(contact: ContactRow) {
  if (saving.value || contact.company?.id === props.companyId) return
  if (contact.company) {
    const ok = await confirm({
      title: `¿Mover a ${contact.name}?`,
      message: `Dejará de pertenecer a ${contact.company.name} y pasará a ${props.companyName}.`,
      confirmLabel: 'Mover',
    })
    if (!ok) return
  }
  saving.value = true
  try {
    await $fetch(`/api/contacts/${contact.id}`, { method: 'PATCH', body: { companyId: props.companyId } })
    toast.success(`${contact.name} vinculado a ${props.companyName}`)
    emit('linked')
    emit('close')
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo vincular el contacto'))
  } finally {
    saving.value = false
  }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) emit('close')
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="open" class="backdrop" @click="emit('close')" />
    </Transition>
    <Transition name="slide">
      <aside v-if="open" class="panel bg-base-100" role="dialog" aria-label="Vincular contacto">
        <header class="flex items-start justify-between gap-2">
          <div>
            <p class="text-xs uppercase tracking-wider opacity-60">{{ companyName }}</p>
            <h2 class="text-xl font-bold">Vincular contacto</h2>
          </div>
          <button class="btn btn-sm btn-ghost btn-square" aria-label="Cerrar" @click="emit('close')">✕</button>
        </header>

        <!-- Nuevo contacto: lo escrito también filtra la lista de abajo -->
        <form class="flex flex-col gap-3" @submit.prevent="create">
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
          <button type="submit" class="btn btn-primary self-end" :disabled="saving || !form.name.trim()">
            <span v-if="saving" class="loading loading-spinner loading-sm" />
            Guardar nuevo
          </button>
        </form>

        <div class="divider my-0 text-xs opacity-60">o elige uno existente</div>

        <p v-if="pending" class="text-sm opacity-60">Cargando contactos…</p>
        <p v-else-if="results.length === 0" class="text-sm opacity-60">
          Ningún contacto coincide. Guarda el nuevo con el formulario de arriba.
        </p>
        <ul v-else class="list bg-base-200 rounded-box">
          <li v-for="contact in results" :key="contact.id" class="list-row items-center">
            <div class="min-w-0">
              <p class="font-medium">{{ contact.name }}</p>
              <p class="text-xs opacity-60 truncate">
                {{ [contact.email, contact.phone].filter(Boolean).join(' · ') || 'Sin datos de contacto' }}
              </p>
              <p v-if="contact.company" class="text-xs opacity-60 truncate">{{ contact.company.name }}</p>
            </div>
            <span v-if="contact.company?.id === companyId" class="badge badge-sm badge-ghost">Ya vinculado</span>
            <button v-else class="btn btn-xs" :disabled="saving" @click="link(contact)">Vincular</button>
          </li>
        </ul>
      </aside>
    </Transition>
  </Teleport>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 40;
  background: rgb(0 0 0 / 0.35);
}

.panel {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 50;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  width: min(30rem, 100vw);
  overflow-y: auto;
  padding: 1.5rem;
  border-left: 1px solid var(--color-base-300);
}

.list-row {
  grid-template-columns: minmax(0, 1fr) auto;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 200ms ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-enter-active,
.slide-leave-active {
  transition: transform 220ms ease;
}

.slide-enter-from,
.slide-leave-to {
  transform: translateX(100%);
}
</style>
