<script setup lang="ts">
// #############
// Imports
// #############
import type { ContactFormValue } from '~/components/contact/ContactForm.vue'

// #############
// Composables
// #############
useHead({ title: 'Nuevo contacto' })

const route = useRoute()
const toast = useToast()
const contacts = useContacts()

// Desde la página de una empresa llega ?companyId=<id> para precargarla
const companyId = typeof route.query.companyId === 'string' ? route.query.companyId : null
const backTo = companyId ? `/companies/${companyId}` : '/contacts'

// #############
// Estado reactivo
// #############
const saving = ref(false)

// #############
// Event handlers
// #############
const create = async (value: ContactFormValue) => {
  saving.value = true
  try {
    const contact = await contacts.create({ ...value })
    toast.success(`Contacto "${contact.name}" creado`)
    await navigateTo(`/contacts/${contact.id}`)
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo crear el contacto'))
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <AppBreadcrumbs :items="[{ label: 'Contactos', to: '/contacts' }, { label: 'Nuevo' }]" />
    <h1 class="text-2xl font-bold mb-6">Nuevo contacto</h1>
    <div class="card bg-base-100 shadow-sm">
      <div class="card-body">
        <ContactForm
          :initial="{ companyId }"
          submit-label="Crear contacto"
          :cancel-to="backTo"
          :saving="saving"
          @submit="create"
        />
      </div>
    </div>
  </div>
</template>
