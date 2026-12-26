<script setup>
import { ref, computed } from 'vue'
import FileUpload from 'primevue/fileupload'
import { useToast } from 'primevue/usetoast'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { useIsDesktop } from '@/composables/useBreakpoint'

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()
const loading = ref(false)
const uploadedFiles = ref({
  photo_id: null,
  proof_of_address: null,
})

const verificationStatus = ref(authStore.user?.account_verify || 'Not Verified')

const getStatusSeverity = (status) => {
  const severities = {
    'Not Verified': 'danger',
    'Under Review': 'warning',
    Verified: 'success',
  }
  return severities[status] || 'info'
}

const onFileSelect = (event, field) => {
  uploadedFiles.value[field] = event.files[0]
  console.log(`${field} selected:`, event.files[0])
}

const submitKYC = async () => {
  // Prevent submission if already under review or verified
  if (verificationStatus.value === 'Under Review' || verificationStatus.value === 'Verified') {
    toast.add({
      severity: 'info',
      summary: t('userFastKYC.cannotSubmit'),
      detail: t('userFastKYC.alreadySubmitted', { status: verificationStatus.value.toLowerCase() }),
      life: 3000,
    })
    return
  }

  if (!uploadedFiles.value.photo_id || !uploadedFiles.value.proof_of_address) {
    toast.add({
      severity: 'warn',
      summary: t('userFastKYC.missingDocuments'),
      detail: t('userFastKYC.uploadBothDocuments'),
      life: 3000,
    })
    return
  }

  loading.value = true

  try {
    const formData = new FormData()
    formData.append('id_card', uploadedFiles.value.photo_id)
    formData.append('proof_of_address', uploadedFiles.value.proof_of_address)

    const resp = await window.API.post('/upload-kyc', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })

    const data = resp.data

    if (data.success === true) {
      // Update auth store user verification status
      if (authStore.user) {
        authStore.user.account_verify = 'Under Review'
        // Update localStorage
        localStorage.setItem('user', JSON.stringify(authStore.user))
      }
      verificationStatus.value = 'Under Review'

      toast.add({
        severity: 'success',
        summary: t('userFastKYC.success'),
        detail: t('userFastKYC.uploadSuccess'),
        life: 5000,
      })

      // Reset form
      uploadedFiles.value = {
        photo_id: null,
        proof_of_address: null,
      }
    } else {
      toast.add({
        severity: 'error',
        summary: t('userFastKYC.uploadFailed'),
        detail: data.message || t('userFastKYC.unknownError'),
        life: 4000,
      })
    }
  } catch (e) {
    console.error('KYC upload error:', e)
    toast.add({
      severity: 'error',
      summary: t('userFastKYC.error'),
      detail: t('userFastKYC.errorUploading'),
      life: 4000,
    })
  } finally {
    loading.value = false
  }
}

// ---------------------------------------------------------------------------
// Design v2 — presentation only. Same look as the KYC page; what is enabled,
// checked and sent is decided above, as before.
// ---------------------------------------------------------------------------
const isDesktop = useIsDesktop()

const STATUS_PILL = {
  danger: 'ds-pill-down',
  warning: 'ds-pill-warn',
  success: 'ds-pill-up',
  info: '',
}
const statusPill = computed(() => STATUS_PILL[getStatusSeverity(verificationStatus.value)] ?? '')
// The stored value in the user's language (the API writes e.g. "Under review")
const statusLabel = computed(() => {
  const value = verificationStatus.value
  const key = {
    verified: 'home.verified',
    'under review': 'home.underReview',
    'not verified': 'userFastKYC.statusNotVerified',
    rejected: 'userKYC.statusRejected',
  }[String(value || '').toLowerCase()]
  return key ? t(key) : value
})
const isLocked = computed(
  () => verificationStatus.value === 'Under Review' || verificationStatus.value === 'Verified',
)

const documents = computed(() => [
  {
    field: 'photo_id',
    title: t('userFastKYC.photoId'),
    desc: t('userFastKYC.photoIdDesc'),
    icon: 'ph-identification-card',
  },
  {
    field: 'proof_of_address',
    title: t('userFastKYC.proofOfAddress'),
    desc: t('userFastKYC.proofOfAddressDesc'),
    icon: 'ph-file-text',
  },
])
</script>

<template>
  <div class="fk" :class="{ 'is-desk': isDesktop }">
    <header class="fk-head">
      <h1 v-if="isDesktop" class="ds-h1">{{ $t('userFastKYC.title') }}</h1>
      <span class="ds-pill" :class="statusPill">{{ statusLabel }}</span>
    </header>

    <!-- Status -->
    <div v-if="verificationStatus === 'Under Review'" class="ds-banner" role="status">
      <i class="ph ph-hourglass-medium"></i>
      <div>
        <div class="ds-banner-title">{{ $t('userFastKYC.verificationInProgress') }}</div>
        <div class="ds-banner-text">{{ $t('userFastKYC.reviewingDocuments') }}</div>
      </div>
    </div>
    <div v-if="verificationStatus === 'Verified'" class="ds-banner ds-info" role="status">
      <i class="ph-fill ph-seal-check"></i>
      <div>
        <div class="ds-banner-title">{{ $t('userFastKYC.identityVerified') }}</div>
        <div class="ds-banner-text">{{ $t('userFastKYC.verifiedSuccess') }}</div>
      </div>
    </div>

    <!-- Upload -->
    <section class="fk-card">
      <div class="fk-intro">
        <h2 class="ds-section-title">{{ $t('userFastKYC.uploadDocuments') }}</h2>
        <p class="fk-desc">{{ $t('userFastKYC.uploadDocumentsDesc') }}</p>
      </div>

      <div class="ds-upload-list">
        <div
          v-for="doc in documents"
          :key="doc.field"
          class="ds-card ds-upload"
          :class="{ 'has-file': uploadedFiles[doc.field], 'is-inline': isDesktop }"
        >
          <span class="ds-upload-icon">
            <i :class="['ph', uploadedFiles[doc.field] ? 'ph-check' : doc.icon]"></i>
          </span>
          <span class="ds-upload-main">
            <span class="ds-upload-title">{{ doc.title }}</span>
            <span class="ds-upload-sub">
              <template v-if="uploadedFiles[doc.field]"
                >{{ $t('userFastKYC.fileSelected') }}:
                <bdi>{{ uploadedFiles[doc.field].name }}</bdi></template
              >
              <template v-else>{{ doc.desc }}</template>
            </span>
          </span>
          <FileUpload
            mode="basic"
            accept="image/*,application/pdf"
            :maxFileSize="5000000"
            :chooseLabel="
              uploadedFiles[doc.field] ? $t('common.edit') : $t('userFastKYC.chooseFile')
            "
            choose-icon="ph ph-upload-simple"
            :disabled="isLocked"
            @select="(e) => onFileSelect(e, doc.field)"
          >
            <template #filelabel><span></span></template>
          </FileUpload>
        </div>
      </div>

      <div class="ds-banner ds-info">
        <i class="ph ph-info"></i>
        <div>
          <div class="ds-banner-title">{{ $t('userFastKYC.importantInfo') }}</div>
          <ul class="fk-info">
            <li>{{ $t('userFastKYC.info1') }}</li>
            <li>{{ $t('userFastKYC.info2') }}</li>
            <li>{{ $t('userFastKYC.info3') }}</li>
            <li>{{ $t('userFastKYC.info4') }}</li>
          </ul>
        </div>
      </div>

      <div class="fk-actions">
        <button
          type="button"
          class="ds-btn ds-btn-primary ds-btn-lg fk-submit"
          :class="{ 'is-loading': loading }"
          :disabled="
            !uploadedFiles.photo_id ||
            !uploadedFiles.proof_of_address ||
            loading ||
            verificationStatus === 'Under Review' ||
            verificationStatus === 'Verified'
          "
          @click="submitKYC"
        >
          <i class="ph ph-check"></i>
          <span class="ds-btn-label">{{ $t('userFastKYC.submitButton') }}</span>
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* ======================== App layout ======================== */
.fk {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 8px var(--gutter) 0;
}
.fk-head {
  display: flex;
  align-items: center;
  gap: 12px;
}
.fk-card {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.fk-intro .ds-section-title {
  margin: 0;
}
.fk-desc {
  margin-top: 4px;
  font-size: 13px;
  color: var(--text-2);
}
.fk-info {
  margin: 6px 0 0;
  padding-inline-start: 18px;
  font-size: 13px;
  color: var(--text-2);
}
.fk-info li + li {
  margin-top: 4px;
}
.fk-submit {
  width: 100%;
}

/* ======================== Website layout ======================== */
.fk.is-desk {
  padding: 0;
}
.fk.is-desk .fk-head {
  justify-content: space-between;
  margin-bottom: 4px;
}
.fk.is-desk .fk-card {
  padding: 24px 26px;
  border-radius: var(--r-card);
  background: var(--bg-raised);
  border: 1px solid var(--line);
  box-shadow: var(--shadow-card);
}
html:not(.dark) .fk.is-desk .fk-card {
  border-color: rgb(16 20 28 / 0.05);
}
.fk.is-desk .fk-actions {
  display: flex;
  justify-content: flex-end;
}
.fk.is-desk .fk-submit {
  width: auto;
}
</style>
