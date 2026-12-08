<script setup lang="ts">
/** Buscador para vincular un contacto existente a una empresa. */
const props = defineProps<{ companyId: string, companyName: string }>()
const emit = defineEmits<{ linked: [] }>()

const toast = useToast()
const { confirm } = useConfirm()

const open = ref(false)
const query = ref('')
const saving = ref(false)
const input = ref<HTMLInputElement>()

const { data: contacts, pending, execute } = useFetch<ContactRow[]>('/api/contacts', {
  immediate: false,
  server: false,
  default: () => [],
})

const results = computed(() => {
  const q = query.value.trim().toLowerCase()
  return contacts.value
    .filter((c) => c.company?.id !== props.companyId)
    .filter((c) => !q || [c.name, c.email].some((v) => v?.toLowerCase().includes(q)))
    .slice(0, 8)
})

async function toggle() {
  open.value = !open.value
  if (!open.value) return
  query.value = ''
  execute() // recarga cada vez para no ofrecer datos viejos
  await nextTick()
  input.value?.focus()
}

async function link(contact: ContactRow) {
  if (saving.value) return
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
    open.value = false
    emit('linked')
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo vincular el contacto'))
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="picker">
    <button type="button" class="btn btn-xs btn-ghost" :aria-expanded="open" @click="toggle">Vincular existente</button>

    <div v-if="open" class="panel bg-base-100 border border-base-300 rounded-box" @keydown.esc="open = false">
      <input
        ref="input"
        v-model="query"
        class="input input-sm w-full"
        placeholder="Buscar por nombre o email…"
        :disabled="saving"
      >
      <p v-if="pending" class="p-3 text-sm opacity-60">Cargando…</p>
      <p v-else-if="results.length === 0" class="p-3 text-sm opacity-60">
        Sin resultados.
        <NuxtLink :to="{ path: '/contacts/new', query: { companyId } }" class="link">Crear contacto</NuxtLink>
      </p>
      <ul v-else class="menu menu-sm w-full p-0 mt-2">
        <li v-for="contact in results" :key="contact.id">
          <button type="button" :disabled="saving" @click="link(contact)">
            <span class="flex flex-col items-start min-w-0">
              <span class="font-medium">{{ contact.name }}</span>
              <span class="text-xs opacity-60 truncate max-w-full">
                {{ contact.email ?? 'Sin email' }}<template v-if="contact.company"> · {{ contact.company.name }}</template>
              </span>
            </span>
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.picker {
  position: relative;
}

.panel {
  position: absolute;
  right: 0;
  top: calc(100% + 0.375rem);
  z-index: 10;
  width: min(20rem, 80vw);
  padding: 0.5rem;
  box-shadow: 0 12px 32px rgb(0 0 0 / 0.18);
}
</style>
