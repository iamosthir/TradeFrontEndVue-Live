<script setup>
import { ref } from 'vue'
import FileUpload from 'primevue/fileupload'
import Button from 'primevue/button'
import Tag from 'primevue/tag'
import { useToast } from 'primevue/usetoast'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'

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
</script>

<template>
  <div class="w-full">
    <div class="flex justify-between items-center mb-8">
      <h1 class="text-3xl font-bold">{{ $t('userFastKYC.title') }}</h1>
      <Tag :severity="getStatusSeverity(verificationStatus)" :value="verificationStatus" />
    </div>

    <!-- Status Info -->
    <div
      v-if="verificationStatus === 'Under Review'"
      class="mb-8 p-6 bg-surface-700/50 rounded-lg border-l-4 border-yellow-500"
    >
      <div class="flex items-start">
        <i class="pi pi-clock text-3xl mr-4 text-yellow-400"></i>
        <div>
          <h3 class="text-xl font-semibold mb-2">{{ $t('userFastKYC.verificationInProgress') }}</h3>
          <p class="text-surface-400">
            {{ $t('userFastKYC.reviewingDocuments') }}
          </p>
        </div>
      </div>
    </div>

    <div
      v-if="verificationStatus === 'Verified'"
      class="mb-8 p-6 bg-surface-700/50 rounded-lg border-l-4 border-primary-500"
    >
      <div class="flex items-start">
        <i class="pi pi-check-circle text-3xl mr-4 text-green-400"></i>
        <div>
          <h3 class="text-xl font-semibold mb-2">{{ $t('userFastKYC.identityVerified') }}</h3>
          <p class="text-surface-400">
            {{ $t('userFastKYC.verifiedSuccess') }}
          </p>
        </div>
      </div>
    </div>

    <!-- Fast KYC Form -->
    <div class="p-6 bg-surface-700/50 rounded-lg">
      <h2 class="text-xl font-semibold mb-1">{{ $t('userFastKYC.uploadDocuments') }}</h2>
      <p class="text-surface-400 text-sm mb-6">
        {{ $t('userFastKYC.uploadDocumentsDesc') }}
      </p>

      <div class="space-y-6">
        <!-- Photo ID -->
        <div>
          <h3 class="text-lg font-medium mb-2 flex items-center">
            <i class="pi pi-id-card mr-2 text-primary-400"></i>
            {{ $t('userFastKYC.photoId') }}
          </h3>
          <p class="text-sm text-surface-400 mb-3">
            {{ $t('userFastKYC.photoIdDesc') }}
          </p>
          <FileUpload
            mode="basic"
            accept="image/*,application/pdf"
            :maxFileSize="5000000"
            @select="(e) => onFileSelect(e, 'photo_id')"
            :chooseLabel="$t('userFastKYC.chooseFile')"
            class="w-full"
            :disabled="verificationStatus === 'Under Review' || verificationStatus === 'Verified'"
            :pt="{
              chooseButton: { class: 'bg-primary-600 hover:bg-primary-700 text-on-primary w-full' },
            }"
          />
          <p v-if="uploadedFiles.photo_id" class="text-sm text-green-400 mt-2">
            <i class="pi pi-check mr-1"></i>
            {{ $t('userFastKYC.fileSelected') }}: {{ uploadedFiles.photo_id.name }}
          </p>
        </div>

        <!-- Proof of Address -->
        <div>
          <h3 class="text-lg font-medium mb-2 flex items-center">
            <i class="pi pi-home mr-2 text-green-400"></i>
            {{ $t('userFastKYC.proofOfAddress') }}
          </h3>
          <p class="text-sm text-surface-400 mb-3">
            {{ $t('userFastKYC.proofOfAddressDesc') }}
          </p>
          <FileUpload
            mode="basic"
            accept="image/*,application/pdf"
            :maxFileSize="5000000"
            @select="(e) => onFileSelect(e, 'proof_of_address')"
            :chooseLabel="$t('userFastKYC.chooseFile')"
            class="w-full"
            :disabled="verificationStatus === 'Under Review' || verificationStatus === 'Verified'"
            :pt="{
              chooseButton: { class: 'bg-primary-600 hover:bg-primary-700 text-on-primary w-full' },
            }"
          />
          <p v-if="uploadedFiles.proof_of_address" class="text-sm text-green-400 mt-2">
            <i class="pi pi-check mr-1"></i>
            {{ $t('userFastKYC.fileSelected') }}: {{ uploadedFiles.proof_of_address.name }}
          </p>
        </div>

        <!-- Info Box -->
        <div class="p-4 bg-primary-900/20 border border-primary-500/50 rounded">
          <div class="flex items-start">
            <i class="pi pi-info-circle text-primary-400 mr-3 mt-1"></i>
            <div class="text-sm text-surface-300">
              <p class="font-medium mb-1">{{ $t('userFastKYC.importantInfo') }}</p>
              <ul class="list-disc list-inside space-y-1 text-surface-400">
                <li>{{ $t('userFastKYC.info1') }}</li>
                <li>{{ $t('userFastKYC.info2') }}</li>
                <li>{{ $t('userFastKYC.info3') }}</li>
                <li>{{ $t('userFastKYC.info4') }}</li>
              </ul>
            </div>
          </div>
        </div>

        <!-- Submit Button -->
        <Button
          :label="$t('userFastKYC.submitButton')"
          @click="submitKYC"
          :loading="loading"
          :disabled="
            !uploadedFiles.photo_id ||
            !uploadedFiles.proof_of_address ||
            loading ||
            verificationStatus === 'Under Review' ||
            verificationStatus === 'Verified'
          "
          class="w-full bg-primary-600 hover:bg-primary-700 text-on-primary font-semibold"
          icon="pi pi-check"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
:deep(.p-fileupload-choose) {
  width: 100%;
}
</style>
