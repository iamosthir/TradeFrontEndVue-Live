<script setup>
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Dialog from 'primevue/dialog'
import Checkbox from 'primevue/checkbox'
import Tag from 'primevue/tag'
import { ref } from 'vue'

const apiKeys = ref([
  {
    id: 1,
    name: 'Production API Key',
    key: 'pk_live_51J...',
    permissions: ['read', 'trade'],
    created: '2024-01-15',
    lastUsed: '2024-10-28',
    status: 'active',
  },
  {
    id: 2,
    name: 'Development Key',
    key: 'pk_test_51J...',
    permissions: ['read'],
    created: '2024-02-20',
    lastUsed: '2024-10-25',
    status: 'active',
  },
  {
    id: 3,
    name: 'Old Trading Bot',
    key: 'pk_live_49H...',
    permissions: ['read', 'trade', 'withdraw'],
    created: '2023-08-10',
    lastUsed: '2024-05-12',
    status: 'inactive',
  },
])

const showCreateDialog = ref(false)
const showViewDialog = ref(false)
const selectedKey = ref(null)

const newApiKey = ref({
  name: '',
  permissions: [],
})

const availablePermissions = ref([
  { label: 'Read Account Data', value: 'read', description: 'View account balance and portfolio' },
  { label: 'Place Trades', value: 'trade', description: 'Execute buy and sell orders' },
  { label: 'Manage Orders', value: 'orders', description: 'Cancel and modify orders' },
  { label: 'Withdraw Funds', value: 'withdraw', description: 'Initiate withdrawals' },
  { label: 'Manage Webhooks', value: 'webhooks', description: 'Create and manage webhooks' },
])

const createApiKey = () => {
  const newKey = {
    id: apiKeys.value.length + 1,
    name: newApiKey.value.name,
    key: `pk_live_${Math.random().toString(36).substring(2, 15)}...`,
    permissions: newApiKey.value.permissions,
    created: new Date().toISOString().split('T')[0],
    lastUsed: 'Never',
    status: 'active',
  }
  apiKeys.value.push(newKey)
  showCreateDialog.value = false
  selectedKey.value = newKey
  showViewDialog.value = true
  resetNewKeyForm()
}

const resetNewKeyForm = () => {
  newApiKey.value = {
    name: '',
    permissions: [],
  }
}

const viewKey = (key) => {
  selectedKey.value = key
  showViewDialog.value = true
}

const revokeKey = (keyId) => {
  const index = apiKeys.value.findIndex(k => k.id === keyId)
  if (index !== -1) {
    apiKeys.value[index].status = 'revoked'
  }
}

const deleteKey = (keyId) => {
  if (confirm('Are you sure you want to delete this API key? This action cannot be undone.')) {
    apiKeys.value = apiKeys.value.filter(k => k.id !== keyId)
  }
}

const copyToClipboard = (text) => {
  navigator.clipboard.writeText(text)
  // You could add a toast notification here
  console.log('Copied to clipboard')
}

const getStatusSeverity = (status) => {
  return {
    active: 'success',
    inactive: 'warning',
    revoked: 'danger',
  }[status]
}
</script>

<template>
  <div class="w-full">
    <div class="flex justify-between items-center mb-8">
      <h1 class="text-3xl font-bold">API Management</h1>
      <Button
        label="Create New API Key"
        @click="showCreateDialog = true"
        class="bg-primary-600 hover:bg-primary-700 text-on-primary font-semibold"
        icon="pi pi-plus"
      />
    </div>

    <!-- API Keys List -->
    <section class="mb-8 p-6 bg-surface-700/50 rounded-lg">
      <h2 class="text-xl font-semibold mb-1">Your API Keys</h2>
      <p class="text-surface-400 text-sm mb-6">
        Manage your API keys to integrate with third-party applications and trading bots.
      </p>

      <DataTable
        :value="apiKeys"
        class="bg-surface-800"
        :pt="{
          root: { class: 'bg-surface-800' },
          header: { class: 'bg-surface-700 text-white' },
          bodyRow: { class: 'bg-surface-800 hover:bg-surface-700 text-white' },
        }"
      >
        <Column field="name" header="Name" class="text-white"></Column>
        <Column field="key" header="API Key" class="text-white">
          <template #body="slotProps">
            <div class="flex items-center">
              <code class="text-sm text-surface-400 mr-2">{{ slotProps.data.key }}</code>
              <Button
                icon="pi pi-eye"
                text
                rounded
                @click="viewKey(slotProps.data)"
                class="p-button-sm text-primary-400 hover:text-primary-300"
              />
            </div>
          </template>
        </Column>
        <Column field="permissions" header="Permissions" class="text-white">
          <template #body="slotProps">
            <div class="flex gap-1 flex-wrap">
              <Tag
                v-for="perm in slotProps.data.permissions"
                :key="perm"
                :value="perm"
                severity="info"
                class="text-xs"
              />
            </div>
          </template>
        </Column>
        <Column field="created" header="Created" class="text-white"></Column>
        <Column field="lastUsed" header="Last Used" class="text-white"></Column>
        <Column field="status" header="Status" class="text-white">
          <template #body="slotProps">
            <Tag
              :value="slotProps.data.status"
              :severity="getStatusSeverity(slotProps.data.status)"
            />
          </template>
        </Column>
        <Column header="Actions" class="text-white">
          <template #body="slotProps">
            <div class="flex gap-2">
              <Button
                v-if="slotProps.data.status === 'active'"
                icon="pi pi-ban"
                text
                rounded
                @click="revokeKey(slotProps.data.id)"
                class="p-button-sm text-yellow-400 hover:text-yellow-300"
                v-tooltip.top="'Revoke'"
              />
              <Button
                icon="pi pi-trash"
                text
                rounded
                @click="deleteKey(slotProps.data.id)"
                class="p-button-sm text-red-400 hover:text-red-300"
                v-tooltip.top="'Delete'"
              />
            </div>
          </template>
        </Column>
      </DataTable>
    </section>

    <!-- API Documentation Section -->
    <section class="mb-8 p-6 bg-surface-700/50 rounded-lg">
      <h2 class="text-xl font-semibold mb-1 flex items-center">
        <i class="pi pi-book mr-2 text-primary-400"></i>
        API Documentation
      </h2>
      <p class="text-surface-400 text-sm mb-4">
        Learn how to integrate our API into your applications.
      </p>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <a
          href="#"
          class="p-4 bg-surface-800/50 rounded hover:bg-surface-800 transition-colors flex items-center justify-between group"
        >
          <div>
            <h3 class="font-medium mb-1 group-hover:text-primary-400">Getting Started Guide</h3>
            <p class="text-sm text-surface-400">Quick start guide for API integration</p>
          </div>
          <i class="pi pi-arrow-right text-surface-400 group-hover:text-primary-400"></i>
        </a>

        <a
          href="#"
          class="p-4 bg-surface-800/50 rounded hover:bg-surface-800 transition-colors flex items-center justify-between group"
        >
          <div>
            <h3 class="font-medium mb-1 group-hover:text-primary-400">API Reference</h3>
            <p class="text-sm text-surface-400">Complete API endpoint documentation</p>
          </div>
          <i class="pi pi-arrow-right text-surface-400 group-hover:text-primary-400"></i>
        </a>

        <a
          href="#"
          class="p-4 bg-surface-800/50 rounded hover:bg-surface-800 transition-colors flex items-center justify-between group"
        >
          <div>
            <h3 class="font-medium mb-1 group-hover:text-primary-400">Code Examples</h3>
            <p class="text-sm text-surface-400">Sample code in multiple languages</p>
          </div>
          <i class="pi pi-arrow-right text-surface-400 group-hover:text-primary-400"></i>
        </a>

        <a
          href="#"
          class="p-4 bg-surface-800/50 rounded hover:bg-surface-800 transition-colors flex items-center justify-between group"
        >
          <div>
            <h3 class="font-medium mb-1 group-hover:text-primary-400">Webhooks Guide</h3>
            <p class="text-sm text-surface-400">Set up real-time event notifications</p>
          </div>
          <i class="pi pi-arrow-right text-surface-400 group-hover:text-primary-400"></i>
        </a>
      </div>
    </section>

    <!-- Create API Key Dialog -->
    <Dialog
      v-model:visible="showCreateDialog"
      header="Create New API Key"
      :modal="true"
      :style="{ width: '600px' }"
      :pt="{
        root: { class: 'bg-surface-800 text-white' },
        header: { class: 'bg-surface-700 text-white border-b border-surface-600' },
        content: { class: 'bg-surface-800' },
      }"
    >
      <div class="space-y-6 py-4">
        <div class="flex flex-col">
          <label for="key-name" class="text-sm font-medium mb-2 text-surface-300">API Key Name</label>
          <InputText
            id="key-name"
            v-model="newApiKey.name"
            placeholder="e.g., Production Trading Bot"
            class="bg-surface-700 border-surface-600 text-white"
          />
          <small class="text-surface-400 mt-1">Give your API key a descriptive name</small>
        </div>

        <div class="flex flex-col">
          <label class="text-sm font-medium mb-3 text-surface-300">Permissions</label>
          <div class="space-y-3">
            <div
              v-for="perm in availablePermissions"
              :key="perm.value"
              class="flex items-start p-3 bg-surface-700/50 rounded hover:bg-surface-700"
            >
              <Checkbox
                v-model="newApiKey.permissions"
                :inputId="perm.value"
                :value="perm.value"
                class="mr-3 mt-1"
              />
              <label :for="perm.value" class="flex-1 cursor-pointer">
                <div class="font-medium">{{ perm.label }}</div>
                <div class="text-sm text-surface-400">{{ perm.description }}</div>
              </label>
            </div>
          </div>
        </div>

        <div class="p-4 bg-yellow-900/20 border border-yellow-500/50 rounded">
          <div class="flex items-start">
            <i class="pi pi-exclamation-triangle text-yellow-400 mr-3 mt-1"></i>
            <div class="text-sm">
              <p class="font-medium mb-1 text-yellow-400">Security Warning</p>
              <p class="text-surface-300">
                API keys are sensitive credentials. Only grant necessary permissions and never share your keys publicly.
              </p>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <Button
          label="Cancel"
          @click="showCreateDialog = false; resetNewKeyForm()"
          class="p-button-text text-surface-400 hover:text-white"
        />
        <Button
          label="Create API Key"
          @click="createApiKey"
          :disabled="!newApiKey.name || newApiKey.permissions.length === 0"
          class="bg-primary-600 hover:bg-primary-700 text-on-primary font-semibold"
          icon="pi pi-check"
        />
      </template>
    </Dialog>

    <!-- View API Key Dialog -->
    <Dialog
      v-model:visible="showViewDialog"
      header="API Key Details"
      :modal="true"
      :style="{ width: '600px' }"
      :pt="{
        root: { class: 'bg-surface-800 text-white' },
        header: { class: 'bg-surface-700 text-white border-b border-surface-600' },
        content: { class: 'bg-surface-800' },
      }"
    >
      <div v-if="selectedKey" class="space-y-6 py-4">
        <div>
          <h3 class="text-sm font-medium text-surface-400 mb-2">API Key Name</h3>
          <p class="text-lg font-semibold">{{ selectedKey.name }}</p>
        </div>

        <div>
          <h3 class="text-sm font-medium text-surface-400 mb-2">API Key</h3>
          <div class="flex items-center p-3 bg-surface-700 rounded font-mono text-sm">
            <code class="flex-1 break-all">{{ selectedKey.key }}</code>
            <Button
              icon="pi pi-copy"
              text
              @click="copyToClipboard(selectedKey.key)"
              class="ml-2 text-primary-400 hover:text-primary-300"
            />
          </div>
          <small class="text-surface-400 mt-1">Make sure to copy your API key now. You won't be able to see it again!</small>
        </div>

        <div>
          <h3 class="text-sm font-medium text-surface-400 mb-2">Permissions</h3>
          <div class="flex gap-2 flex-wrap">
            <Tag
              v-for="perm in selectedKey.permissions"
              :key="perm"
              :value="perm"
              severity="info"
            />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <h3 class="text-sm font-medium text-surface-400 mb-1">Created</h3>
            <p>{{ selectedKey.created }}</p>
          </div>
          <div>
            <h3 class="text-sm font-medium text-surface-400 mb-1">Last Used</h3>
            <p>{{ selectedKey.lastUsed }}</p>
          </div>
        </div>

        <div class="p-4 bg-primary-900/20 border border-primary-500/50 rounded">
          <div class="flex items-start">
            <i class="pi pi-info-circle text-primary-400 mr-3 mt-1"></i>
            <div class="text-sm text-surface-300">
              <p class="font-medium mb-1">Keep your API key secure</p>
              <ul class="list-disc list-inside space-y-1 text-surface-400">
                <li>Never share your API key in public repositories</li>
                <li>Rotate keys regularly for better security</li>
                <li>Revoke keys immediately if compromised</li>
                <li>Use environment variables to store keys</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <Button
          label="Close"
          @click="showViewDialog = false"
          class="bg-surface-600 hover:bg-surface-700 text-white"
        />
      </template>
    </Dialog>
  </div>
</template>

<style scoped>
:deep(.p-datatable .p-datatable-thead > tr > th) {
  background-color: #374151;
  color: white;
  border-color: #4b5563;
}
:deep(.p-datatable .p-datatable-tbody > tr) {
  background-color: #1f2937;
  color: white;
}
:deep(.p-datatable .p-datatable-tbody > tr:hover) {
  background-color: #374151;
}
:deep(.p-datatable .p-datatable-tbody > tr > td) {
  border-color: #4b5563;
}
:deep(.p-dialog .p-dialog-header) {
  background-color: #374151;
  color: white;
}
:deep(.p-dialog .p-dialog-content) {
  background-color: #1f2937;
  color: white;
}
:deep(.p-dialog .p-dialog-footer) {
  background-color: #1f2937;
  border-top: 1px solid #4b5563;
}
</style>
