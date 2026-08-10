<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'
import Image from 'primevue/image'
import Dialog from 'primevue/dialog'
import ProgressSpinner from 'primevue/progressspinner'
import Message from 'primevue/message'
import ClientApi from '@/ClientApi'

const { t } = useI18n()
const toast = useToast()

// State management
const documents = ref({
  id_document_path: null,
  proof_of_address_path: null,
  selfie_path: null,
})
const loading = ref(false)
const error = ref(null)
const selectedDocument = ref(null)
const showPreviewModal = ref(false)

// Document types configuration
const documentTypes = ref([
  {
    key: 'id_document_path',
    label: t('verificationDocuments.idDocument'),
    icon: 'pi-id-card',
    color: 'blue',
  },
  {
    key: 'proof_of_address_path',
    label: t('verificationDocuments.proofOfAddress'),
    icon: 'pi-home',
    color: 'green',
  },
  {
    key: 'selfie_path',
    label: t('verificationDocuments.selfie'),
    icon: 'pi-user',
    color: 'purple',
  },
])

// Fetch verification documents from API
const fetchVerificationDocuments = async () => {
  try {
    loading.value = true
    error.value = null

    const response = await ClientApi.get('/get-verified-documents')

    if (response.data.success) {
      documents.value = response.data.data || {
        id_document_path: null,
        proof_of_address_path: null,
        selfie_path: null,
      }
    } else {
      error.value = response.data.message || 'Failed to load documents'
    }
  } catch (err) {
    console.error('Error fetching verification documents:', err)
    error.value = t('verificationDocuments.errorLoading')

    // Show error toast
    toast.add({
      severity: 'error',
      summary: t('verificationDocuments.error'),
      detail: t('verificationDocuments.errorLoading'),
      life: 5000,
    })
  } finally {
    loading.value = false
  }
}

// Open document preview modal
const openDocumentPreview = (documentType) => {
  const documentUrl = documents.value[documentType.key]
  if (!documentUrl) {
    toast.add({
      severity: 'warn',
      summary: t('verificationDocuments.warning'),
      detail: t('verificationDocuments.documentNotAvailable'),
      life: 3000,
    })
    return
  }

  selectedDocument.value = {
    type: documentType,
    url: documentUrl,
  }
  showPreviewModal.value = true
}

// Open document in new tab
const openDocumentInNewTab = (documentType) => {
  const documentUrl = documents.value[documentType.key]
  if (!documentUrl) {
    toast.add({
      severity: 'warn',
      summary: t('verificationDocuments.warning'),
      detail: t('verificationDocuments.documentNotAvailable'),
      life: 3000,
    })
    return
  }

  window.open(documentUrl, '_blank')
}

// Close preview modal
const closePreviewModal = () => {
  showPreviewModal.value = false
  selectedDocument.value = null
}

// Get document thumbnail URL (assuming API provides thumbnails or we use the same URL)
const getDocumentThumbnail = (documentType) => {
  const documentUrl = documents.value[documentType.key]
  if (!documentUrl) return null

  // For images, we can use the same URL as thumbnail
  // For PDFs, we might need a different approach or show a placeholder
  return documentUrl
}

// Check if document is available
const isDocumentAvailable = (documentType) => {
  return !!documents.value[documentType.key]
}

// Get document color class
const getDocumentColorClass = (color) => {
  const colorClasses = {
    blue: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    green: 'bg-green-500/20 text-green-400 border-green-500/30',
    purple: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  }
  return colorClasses[color] || 'bg-surface-500/20 text-surface-400 border-surface-500/30'
}

// Fetch data on component mount
onMounted(() => {
  fetchVerificationDocuments()
})
</script>

<template>
  <div class="w-full">
    <!-- Header -->
    <div class="flex justify-between items-center mb-8">
      <div>
        <h1 class="text-3xl font-bold">{{ t('verificationDocuments.title') }}</h1>
        <p class="text-surface-400 mt-2">{{ t('verificationDocuments.description') }}</p>
      </div>

      <!-- Refresh Button -->
      <Button
        :label="t('common.refresh')"
        icon="pi pi-refresh"
        @click="fetchVerificationDocuments"
        :loading="loading"
        class="bg-surface-700 hover:bg-surface-600 text-white"
      />
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="flex justify-center items-center py-20">
      <ProgressSpinner
        strokeWidth="4"
        class="w-12 h-12"
        :aria-label="t('verificationDocuments.loading')"
      />
      <span class="ml-3 text-surface-400">{{ t('verificationDocuments.loading') }}</span>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="mb-6">
      <Message severity="error" :closable="false">
        <div class="flex items-center gap-2">
          <i class="pi pi-exclamation-triangle text-lg"></i>
          <span>{{ error }}</span>
        </div>
      </Message>
    </div>

    <!-- Documents Grid -->
    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <div
        v-for="docType in documentTypes"
        :key="docType.key"
        class="bg-surface-700/50 rounded-lg border border-surface-600/50 overflow-hidden transition-all duration-300 hover:shadow-lg hover:border-surface-500"
      >
        <!-- Document Card Header -->
        <div class="p-4 border-b border-surface-600/50" :class="getDocumentColorClass(docType.color)">
          <div class="flex items-center gap-3">
            <i :class="['pi', docType.icon, 'text-2xl']"></i>
            <h3 class="font-semibold text-lg">{{ docType.label }}</h3>
          </div>
        </div>

        <!-- Document Content -->
        <div class="p-4">
          <div v-if="isDocumentAvailable(docType)" class="space-y-4">
            <!-- Document Thumbnail -->
            <div class="relative aspect-video bg-surface-800 rounded-lg overflow-hidden">
              <Image
                v-if="getDocumentThumbnail(docType)"
                :src="getDocumentThumbnail(docType)"
                :alt="docType.label"
                class="w-full h-full object-contain"
                preview
              />
              <div v-else class="w-full h-full flex items-center justify-center text-surface-500">
                <i class="pi pi-file text-4xl"></i>
              </div>
            </div>

            <!-- Action Buttons -->
            <div class="flex gap-2">
              <!-- Preview Button -->
              <Button
                :label="t('verificationDocuments.viewDocument')"
                icon="pi pi-eye"
                @click="openDocumentPreview(docType)"
                class="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                size="small"
              />

              <!-- Open in New Tab Button -->
              <Button
                :label="t('verificationDocuments.openInNewTab')"
                icon="pi pi-external-link"
                @click="openDocumentInNewTab(docType)"
                class="flex-1 bg-surface-600 hover:bg-surface-700 text-white"
                size="small"
              />
            </div>
          </div>

          <!-- No Document State -->
          <div v-else class="text-center py-8 text-surface-500">
            <i class="pi pi-file-times text-4xl mb-3"></i>
            <p class="text-sm">{{ t('verificationDocuments.documentNotAvailable') }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- No Documents State -->
    <div
      v-if="!loading && !error && !Object.values(documents).some((doc) => doc)"
      class="text-center py-20"
    >
      <i class="pi pi-folder-open text-6xl text-surface-500 mb-4"></i>
      <h3 class="text-xl font-semibold text-surface-400 mb-2">
        {{ t('verificationDocuments.noDocuments') }}
      </h3>
      <p class="text-surface-500">{{ t('verificationDocuments.noSubmitted') }}</p>
    </div>

    <!-- Document Preview Modal -->
    <Dialog
      v-model:visible="showPreviewModal"
      :header="
        selectedDocument
          ? `${t('verificationDocuments.documentPreview')} - ${selectedDocument.type.label}`
          : ''
      "
      :modal="true"
      :closable="true"
      :dismissableMask="true"
      :style="{ width: '90vw', maxWidth: '800px' }"
      @hide="closePreviewModal"
    >
      <div v-if="selectedDocument" class="space-y-4">
        <!-- Document Preview -->
        <div class="bg-surface-800 rounded-lg p-4">
          <Image
            v-if="selectedDocument.url"
            :src="selectedDocument.url"
            :alt="selectedDocument.type.label"
            class="w-full max-h-[60vh] object-contain"
            preview
          />
          <div v-else class="text-center py-8 text-surface-500">
            <i class="pi pi-exclamation-triangle text-4xl mb-3"></i>
            <p>{{ t('verificationDocuments.failedToLoadDocument') }}</p>
          </div>
        </div>

        <!-- Modal Actions -->
        <div class="flex justify-end gap-2 pt-4 border-t border-surface-700">
          <Button
            :label="t('verificationDocuments.openInNewTab')"
            icon="pi pi-external-link"
            @click="openDocumentInNewTab(selectedDocument.type)"
            class="bg-surface-600 hover:bg-surface-700 text-white"
          />
          <Button
            :label="t('verificationDocuments.close')"
            icon="pi pi-times"
            @click="closePreviewModal"
            class="bg-blue-600 hover:bg-blue-700 text-white"
            autofocus
          />
        </div>
      </div>
    </Dialog>
  </div>
</template>

<style scoped>
:deep(.p-image) {
  width: 100%;
  height: 100%;
}

:deep(.p-image-preview) {
  z-index: 9999;
}

:deep(.p-dialog) {
  background-color: #1f2937;
  color: white;
}

:deep(.p-dialog-header) {
  background-color: #374151;
  border-bottom: 1px solid #4b5563;
}

:deep(.p-dialog-content) {
  background-color: #1f2937;
}

:deep(.p-progress-spinner-circle) {
  stroke: #3b82f6;
}
</style>
