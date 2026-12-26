<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useToast } from 'primevue/usetoast'
import Image from 'primevue/image'
import ClientApi from '@/ClientApi'
import DsSheet from '@/components/v2/DsSheet.vue'
import { useIsDesktop } from '@/composables/useBreakpoint'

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

// Fetch data on component mount
onMounted(() => {
  fetchVerificationDocuments()
})

// ---------------------------------------------------------------------------
// Design v2 — presentation only. Fetching, preview and "open in new tab" are
// the functions above.
// ---------------------------------------------------------------------------
const isDesktop = useIsDesktop()

const ICONS = {
  id_document_path: 'ph-identification-card',
  proof_of_address_path: 'ph-file-text',
  selfie_path: 'ph-camera',
}
const hasAnyDocument = computed(() => Object.values(documents.value || {}).some((doc) => doc))

// PDFs (ID and proof of address may be PDFs) get a file tile, not a broken image
const isPdf = (url) => /\.pdf($|[?#])/i.test(String(url || ''))
const fileName = (url) => {
  try {
    return decodeURIComponent(new URL(url, window.location.href).pathname.split('/').pop())
  } catch {
    return String(url || '')
      .split('/')
      .pop()
  }
}
const failedImages = ref({})
const imageFailed = (url) => !!failedImages.value[url]
const markFailed = (url) => {
  failedImages.value = { ...failedImages.value, [url]: true }
}

// The preview keeps its content while the sheet closes
const shownDocument = ref(null)
watch(selectedDocument, (doc) => {
  if (doc) shownDocument.value = doc
})
</script>

<template>
  <div class="vd" :class="{ 'is-desk': isDesktop }">
    <!-- App top bar: refresh -->
    <Teleport v-if="!isDesktop" defer to="#ds-topbar-actions">
      <button
        type="button"
        class="ds-icon-btn"
        :aria-label="t('common.refresh')"
        :disabled="loading"
        @click="fetchVerificationDocuments"
      >
        <i class="ph ph-arrow-clockwise" :class="{ 'vd-spin': loading }"></i>
      </button>
    </Teleport>

    <header class="vd-head">
      <div>
        <h1 v-if="isDesktop" class="ds-h1">{{ t('verificationDocuments.title') }}</h1>
        <p class="vd-desc">{{ t('verificationDocuments.description') }}</p>
      </div>
      <button
        v-if="isDesktop"
        type="button"
        class="ds-btn ds-btn-secondary ds-btn-sm"
        :disabled="loading"
        @click="fetchVerificationDocuments"
      >
        <i class="ph ph-arrow-clockwise" :class="{ 'vd-spin': loading }"></i>
        <span class="ds-btn-label">{{ t('common.refresh') }}</span>
      </button>
    </header>

    <!-- Loading -->
    <div v-if="loading" class="vd-grid" :aria-label="t('verificationDocuments.loading')">
      <div v-for="n in 3" :key="n" class="ds-card vd-card" aria-hidden="true">
        <div class="vd-card-head">
          <span class="ds-skel" style="width: 36px; height: 36px; border-radius: 10px"></span>
          <span class="ds-skel" style="width: 110px; height: 14px"></span>
        </div>
        <div class="ds-skel vd-thumb"></div>
        <div class="ds-skel" style="height: 36px; border-radius: 999px"></div>
      </div>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="ds-banner ds-danger" role="alert">
      <i class="ph ph-warning-circle"></i>
      <div class="ds-banner-text">{{ error }}</div>
    </div>

    <!-- Nothing submitted yet -->
    <div v-else-if="!hasAnyDocument" class="ds-card ds-empty vd-empty">
      <div class="ds-empty-icon"><i class="ph ph-folder-open"></i></div>
      <div class="ds-empty-title">{{ t('verificationDocuments.noDocuments') }}</div>
      <p class="ds-empty-text">{{ t('verificationDocuments.noSubmitted') }}</p>
      <RouterLink :to="{ name: 'user.kyc' }" class="ds-btn ds-btn-primary ds-btn-sm">
        <i class="ph ph-shield-check"></i>
        <span class="ds-btn-label">{{ t('home.verifyNow') }}</span>
      </RouterLink>
    </div>

    <!-- Documents -->
    <div v-else class="vd-grid">
      <article
        v-for="docType in documentTypes"
        :key="docType.key"
        class="ds-card vd-card"
        :class="{ 'is-missing': !isDocumentAvailable(docType) }"
      >
        <div class="vd-card-head">
          <span class="vd-icon"><i :class="['ph', ICONS[docType.key]]"></i></span>
          <h3 class="vd-title">{{ docType.label }}</h3>
          <i v-if="isDocumentAvailable(docType)" class="ph-fill ph-check-circle vd-ok"></i>
        </div>

        <template v-if="isDocumentAvailable(docType)">
          <div class="vd-thumb">
            <div v-if="isPdf(getDocumentThumbnail(docType))" class="vd-file">
              <i class="ph ph-file-pdf"></i>
              <span dir="auto">{{ fileName(getDocumentThumbnail(docType)) }}</span>
            </div>
            <div v-else-if="imageFailed(getDocumentThumbnail(docType))" class="vd-file">
              <i class="ph ph-image-broken"></i>
              <span>{{ t('verificationDocuments.failedToLoadDocument') }}</span>
            </div>
            <Image
              v-else
              :src="getDocumentThumbnail(docType)"
              :alt="docType.label"
              class="vd-image"
              preview
              @error="markFailed(getDocumentThumbnail(docType))"
            />
          </div>
          <div class="vd-actions">
            <button
              type="button"
              class="ds-btn ds-btn-tint ds-btn-sm"
              @click="openDocumentPreview(docType)"
            >
              <i class="ph ph-eye"></i>
              <span class="ds-btn-label">{{ t('verificationDocuments.viewDocument') }}</span>
            </button>
            <button
              type="button"
              class="ds-btn ds-btn-secondary ds-btn-sm"
              @click="openDocumentInNewTab(docType)"
            >
              <i class="ph ph-arrow-square-out"></i>
              <span class="ds-btn-label">{{ t('verificationDocuments.openInNewTab') }}</span>
            </button>
          </div>
        </template>
        <div v-else class="vd-none">
          <i class="ph ph-file-x"></i>
          <span>{{ t('verificationDocuments.documentNotAvailable') }}</span>
        </div>
      </article>
    </div>

    <!-- Preview -->
    <DsSheet
      :open="showPreviewModal"
      :title="
        shownDocument
          ? `${t('verificationDocuments.documentPreview')} - ${shownDocument.type.label}`
          : ''
      "
      @update:open="(value) => !value && closePreviewModal()"
    >
      <div v-if="shownDocument" class="vd-preview">
        <div v-if="!shownDocument.url" class="vd-file">
          <i class="ph ph-warning"></i>
          <span>{{ t('verificationDocuments.failedToLoadDocument') }}</span>
        </div>
        <div v-else-if="isPdf(shownDocument.url)" class="vd-file">
          <i class="ph ph-file-pdf"></i>
          <span dir="auto">{{ fileName(shownDocument.url) }}</span>
        </div>
        <div v-else-if="imageFailed(shownDocument.url)" class="vd-file">
          <i class="ph ph-image-broken"></i>
          <span>{{ t('verificationDocuments.failedToLoadDocument') }}</span>
        </div>
        <Image
          v-else
          :src="shownDocument.url"
          :alt="shownDocument.type.label"
          class="vd-image"
          preview
          @error="markFailed(shownDocument.url)"
        />
      </div>
      <template #foot>
        <div class="ds-grid-2">
          <button
            type="button"
            class="ds-btn ds-btn-secondary ds-btn-lg"
            :disabled="!shownDocument"
            @click="openDocumentInNewTab(shownDocument.type)"
          >
            <i class="ph ph-arrow-square-out"></i>
            <span class="ds-btn-label">{{ t('verificationDocuments.openInNewTab') }}</span>
          </button>
          <button type="button" class="ds-btn ds-btn-primary ds-btn-lg" @click="closePreviewModal">
            {{ t('verificationDocuments.close') }}
          </button>
        </div>
      </template>
    </DsSheet>
  </div>
</template>

<style scoped>
/* ======================== App layout ======================== */
.vd {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 8px var(--gutter) 0;
}
.vd-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
}
.vd-desc {
  font-size: 13px;
  color: var(--text-2);
}
.vd-spin {
  animation: ds-spin 800ms linear infinite;
}
.vd-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
}
.vd-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
}
.vd-card-head {
  display: flex;
  align-items: center;
  gap: 10px;
}
.vd-icon {
  flex: none;
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  background: var(--accent-soft);
  color: var(--accent-text);
  font-size: 19px;
}
.vd-card.is-missing .vd-icon {
  background: var(--fill);
  color: var(--text-3);
}
.vd-title {
  flex: 1;
  min-width: 0;
  font-size: 15px;
  font-weight: 600;
}
.vd-ok {
  font-size: 18px;
  color: var(--up);
}
.vd-thumb {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: var(--r-tile);
  background: var(--fill);
}
.vd-thumb :deep(.p-image),
.vd-preview :deep(.p-image) {
  display: block;
  width: 100%;
  height: 100%;
}
.vd-thumb :deep(.p-image img) {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.vd-file {
  height: 100%;
  min-height: 120px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px;
  text-align: center;
  font-size: 13px;
  color: var(--text-2);
  overflow-wrap: anywhere;
}
.vd-file i {
  font-size: 36px;
  color: var(--text-3);
}
.vd-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.vd-none {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 22px 12px;
  border-radius: var(--r-tile);
  background: var(--fill);
  font-size: 13px;
  color: var(--text-3);
}
.vd-none i {
  font-size: 30px;
}
.vd-empty .ds-btn {
  margin-top: 16px;
}

/* Preview sheet */
.vd-preview {
  display: grid;
  place-items: center;
  min-height: 220px;
  border-radius: var(--r-tile);
  background: var(--fill);
  overflow: hidden;
}
.vd-preview :deep(.p-image img) {
  display: block;
  width: 100%;
  max-height: 60vh;
  object-fit: contain;
}

/* ======================== Website layout ======================== */
.vd.is-desk {
  padding: 0;
  gap: 20px;
}
.vd.is-desk .vd-desc {
  margin-top: 4px;
  font-size: 14px;
}
.vd.is-desk .vd-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}
/* narrower cards: the two buttons stack */
.vd.is-desk .vd-actions {
  grid-template-columns: minmax(0, 1fr);
}
@media (max-width: 1279px) {
  .vd.is-desk .vd-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
