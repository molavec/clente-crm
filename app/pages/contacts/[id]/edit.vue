<script setup lang="ts">
const route = useRoute()
const id = String(route.params.id)
const toast = useToast()
const saving = ref(false)

const { data: contact, error } = await useFetch<ContactDetail>(`/api/contacts/${id}`)
useHead({ title: () => `Editar ${contact.value?.name ?? 'contacto'}` })

async function save(value: { name: string, email: string, phone: string, companyId: string | null }) {
  saving.value = true
  try {
    await $fetch(`/api/contacts/${id}`, { method: 'PATCH', body: value })
    toast.success('Contacto actualizado')
    await navigateTo(`/contacts/${id}`)
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo guardar el contacto'))
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <AppBreadcrumbs
      :items="[
        { label: 'Contactos', to: '/contacts' },
        { label: contact?.name ?? '…', to: `/contacts/${id}` },
        { label: 'Editar' },
      ]"
    />
    <div v-if="error" class="alert alert-error">
      {{ error.statusCode === 404 ? 'El contacto no existe.' : 'No se pudo cargar el contacto.' }}
    </div>
    <template v-else-if="contact">
      <h1 class="text-2xl font-bold mb-6">Editar contacto</h1>
      <div class="card bg-base-100 shadow-sm">
        <div class="card-body">
          <ContactForm
            :initial="{ name: contact.name, email: contact.email ?? '', phone: contact.phone ?? '', companyId: contact.company?.id ?? null }"
            submit-label="Guardar cambios"
            :cancel-to="`/contacts/${id}`"
            :saving="saving"
            @submit="save"
          />
        </div>
      </div>
    </template>
  </div>
</template>
