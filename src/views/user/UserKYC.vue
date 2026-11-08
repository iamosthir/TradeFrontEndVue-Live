<script setup>
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import Dropdown from 'primevue/dropdown'
import FileUpload from 'primevue/fileupload'
import DatePicker from 'primevue/datepicker'
import Popover from 'primevue/popover'
import Tag from 'primevue/tag'
import Steps from 'primevue/steps'
import Toast from 'primevue/toast'
import { useToast } from 'primevue/usetoast'
import { useI18n } from 'vue-i18n'
import { ref, onMounted, computed, nextTick } from 'vue'
import { useAuthStore } from '@/stores/auth'
import ClientApi from '@/ClientApi'
import CountryCodesData from '@/data/CountryCodes.json'

const { t } = useI18n()
const toast = useToast()
const authStore = useAuthStore()
const currentStep = ref(0)
const verificationStatus = ref('pending') // pending, verified, rejected, in-review
const isSubmitting = ref(false)
const validationErrors = ref({})

// Check if KYC is verified (handles both string "1" and number 1)
const isKycVerified = computed(() => authStore.user?.is_full_kyc_done == 1)

const steps = computed(() => [
  { label: t('userKYC.personalInfo') },
  { label: t('userKYC.documents') },
  { label: t('userKYC.verification') },
])

const kycData = ref({
  // Personal Information
  fullName: '',
  dateOfBirth: null,
  nationality: null,
  idType: null,
  idNumber: '',
  address: '',
  city: '',
  state: '',
  postalCode: '',
  country: null,

  // Documents
  idDocument: null,
  proofOfAddress: null,
  selfie: null,
})

const countries = ref(CountryCodesData)

const idTypes = computed(() => [
  { name: t('userKYC.passport'), code: 'passport' },
  { name: t('userKYC.driversLicense'), code: 'drivers_license' },
  { name: t('userKYC.nationalIdCard'), code: 'national_id' },
  { name: t('userKYC.residencePermit'), code: 'residence_permit' },
])

const getStatusSeverity = (status) => {
  const severities = {
    pending: 'warning',
    'in-review': 'info',
    verified: 'success',
    rejected: 'danger',
  }
  return severities[status] || 'info'
}

const getStatusLabel = (status) => {
  const labels = {
    pending: t('userKYC.statusPending'),
    'in-review': t('userKYC.statusInReview'),
    verified: t('userKYC.statusVerified'),
    rejected: t('userKYC.statusRejected'),
  }
  return labels[status] || status
}

const nextStep = () => {
  if (currentStep.value < 2) {
    currentStep.value++
  }
}

const prevStep = () => {
  if (currentStep.value > 0) {
    currentStep.value--
  }
}

const formatDateForAPI = (date) => {
  if (!date) return ''
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const submitVerification = async () => {
  try {
    // Reset validation errors
    validationErrors.value = {}
    isSubmitting.value = true

    // Prepare FormData
    const formData = new FormData()

    // Add personal information
    formData.append('full_name', kycData.value.fullName || '')
    formData.append('date_of_birth', formatDateForAPI(kycData.value.dateOfBirth))
    formData.append('nationality', kycData.value.nationality?.name || '')
    formData.append('nationality_code', kycData.value.nationality?.code || '')
    formData.append('id_type', kycData.value.idType?.code || '')
    formData.append('id_number', kycData.value.idNumber || '')
    formData.append('address', kycData.value.address || '')
    formData.append('city', kycData.value.city || '')
    formData.append('state', kycData.value.state || '')
    formData.append('postal_code', kycData.value.postalCode || '')
    formData.append('country', kycData.value.country?.name || '')
    formData.append('country_code', kycData.value.country?.code || '')

    // Add documents
    if (kycData.value.idDocument) {
      formData.append('id_document', kycData.value.idDocument)
    }
    if (kycData.value.proofOfAddress) {
      formData.append('proof_of_address', kycData.value.proofOfAddress)
    }
    if (kycData.value.selfie) {
      formData.append('selfie', kycData.value.selfie)
    }

    // Make API call
    const response = await ClientApi.post('/submit-kyc', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })

    // Handle success
    if (response.data.success) {
      verificationStatus.value = 'in-review'

      toast.add({
        severity: 'success',
        summary: t('userKYC.success'),
        detail: response.data.message || t('userKYC.submitSuccess'),
        life: 5000,
      })

      // Optionally store the kyc_id or other data
      console.log('KYC Submission Response:', response.data.data)
    }
  } catch (error) {
    console.error('KYC Submission Error:', error)

    if (error.response) {
      const { status, data } = error.response

      // Handle validation errors (422)
      if (status === 422) {
        if (data.errors) {
          // Store validation errors
          validationErrors.value = data.errors

          // Navigate to first step if there are errors in personal info
          const personalInfoFields = ['full_name', 'date_of_birth', 'id_type', 'id_number']
          const hasPersonalInfoError = Object.keys(data.errors).some((field) =>
            personalInfoFields.includes(field),
          )
          if (hasPersonalInfoError && currentStep.value !== 0) {
            currentStep.value = 0
          }

          // Navigate to document step if there are errors in documents
          const documentFields = ['id_document', 'proof_of_address', 'selfie']
          const hasDocumentError = Object.keys(data.errors).some((field) =>
            documentFields.includes(field),
          )
          if (hasDocumentError && !hasPersonalInfoError && currentStep.value !== 1) {
            currentStep.value = 1
          }

          // Show first error in toast
          const firstError = Object.values(data.errors)[0][0]
          toast.add({
            severity: 'error',
            summary: t('userKYC.validationError'),
            detail: firstError || data.message,
            life: 5000,
          })
        } else if (data.message) {
          // Pending application exists
          toast.add({
            severity: 'warn',
            summary: t('userKYC.pendingApplication'),
            detail: data.message,
            life: 5000,
          })
        }
      }
      // Handle server errors (500)
      else if (status === 500) {
        toast.add({
          severity: 'error',
          summary: t('userKYC.serverError'),
          detail: data.message || t('userKYC.serverErrorMsg'),
          life: 5000,
        })
      }
      // Handle other errors
      else {
        toast.add({
          severity: 'error',
          summary: t('userKYC.error'),
          detail: data.message || t('userKYC.unexpectedError'),
          life: 5000,
        })
      }
    } else {
      // Network error or other issues
      toast.add({
        severity: 'error',
        summary: t('userKYC.networkError'),
        detail: t('userKYC.networkErrorMsg'),
        life: 5000,
      })
    }
  } finally {
    isSubmitting.value = false
  }
}

const onFileUpload = (event, field) => {
  kycData.value[field] = event.files[0]
  console.log(`${field} uploaded:`, event.files[0])
  // Clear validation error for this field
  if (validationErrors.value[field]) {
    delete validationErrors.value[field]
  }
}

const getValidationError = (fieldName) => {
  return validationErrors.value[fieldName] ? validationErrors.value[fieldName][0] : null
}

const clearValidationError = (fieldName) => {
  if (validationErrors.value[fieldName]) {
    delete validationErrors.value[fieldName]
  }
}

// The date of birth is a plain numeric text input rather than PrimeVue's own,
// for two reasons: PrimeVue hardcodes inputmode="none" on the DatePicker input,
// which stops the on-screen keyboard from ever opening on phones, and it writes
// that input imperatively, which a mask cannot share. The calendar is still
// available through the icon, as an inline DatePicker inside a popover.
const dobToday = new Date()
const minDob = new Date(dobToday.getFullYear() - 100, dobToday.getMonth(), dobToday.getDate())
const maxDob = dobToday
const dobInputError = ref(false)
const dobText = ref('')
const dobInput = ref(null)
const dobPanel = ref(null)

// Builds "dd/mm/yyyy" from a stream of digits, dropping any digit that would
// make the day or month impossible. Each segment completes as soon as no
// further digit could keep it valid: a leading 4-9 is a whole day (5 -> 05),
// a leading 2-9 a whole month (6 -> 06). A second digit that overflows the
// segment is discarded and the leading digit is padded instead, so 32 -> 03
// and 56 -> 05, matching how people correct a mistyped date.
const buildDobSegments = (digits) => {
  let day = ''
  let month = ''
  let year = ''

  for (const char of digits) {
    if (day.length < 2) {
      if (day === '') {
        day = char >= '4' ? `0${char}` : char
      } else {
        const candidate = day + char
        // A leading 0 stays open, so 0 then 0 keeps waiting for a real day.
        day = Number(candidate) >= 1 && Number(candidate) <= 31 ? candidate : `0${day}`
      }
      // "00" is not a day: fall back to an open segment rather than a wrong one.
      if (day === '00') day = '0'
    } else if (month.length < 2) {
      if (month === '') {
        month = char >= '2' ? `0${char}` : char
      } else {
        const candidate = month + char
        month = Number(candidate) >= 1 && Number(candidate) <= 12 ? candidate : `0${month}`
      }
      if (month === '00') month = '0'
    } else if (year.length < 4) {
      year += char
    }
  }

  return { day, month, year }
}

const formatDobSegments = ({ day, month, year }) => {
  if (day.length < 2) return day
  if (month.length < 2) return `${day}/${month}`
  return `${day}/${month}/${year}`
}

// A complete, real date, or null while the field is still being filled in.
const dobSegmentsToDate = ({ day, month, year }) => {
  if (day.length !== 2 || month.length !== 2 || year.length !== 4) return null
  const parsed = new Date(Number(year), Number(month) - 1, Number(day))
  // Reject dates JavaScript would silently roll over, e.g. 31/02/1990.
  if (
    parsed.getFullYear() !== Number(year) ||
    parsed.getMonth() !== Number(month) - 1 ||
    parsed.getDate() !== Number(day)
  ) {
    return null
  }
  return parsed < minDob || parsed > maxDob ? null : parsed
}

const formatDobText = (date) => {
  if (!date) return ''
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${day}/${month}/${date.getFullYear()}`
}

// Re-runs the mask over whatever is now in the field and syncs the model.
// Deleting is handled by the same pass: a trailing "/" disappears with the
// digit before it, so backspace never gets stuck on a separator.
const applyDobMask = (rawText, { trimTrailingDigit = false } = {}) => {
  let digits = String(rawText || '').replace(/\D/g, '')
  if (trimTrailingDigit) digits = digits.slice(0, -1)

  const segments = buildDobSegments(digits)
  dobText.value = formatDobSegments(segments)

  const anyDigits = digits.length > 0
  const parsed = dobSegmentsToDate(segments)
  kycData.value.dateOfBirth = parsed
  // Only complain once the field is full; a half-typed date is not an error.
  dobInputError.value = anyDigits && segments.year.length === 4 && !parsed
  if (parsed) clearValidationError('date_of_birth')
}

// A whole date arriving at once - pasted, or autofilled from the browser's
// stored birthday - is not a digit stream, so read it as a date first and
// accept the shapes people paste: 1990-05-03, 3.5.1990, 03/05/1990.
const dobDigitsFromLooseText = (text) => {
  const parts = String(text || '')
    .trim()
    .split(/\D+/)
    .filter(Boolean)
  if (parts.length !== 3) return null

  const isIso = parts[0].length === 4
  const [day, month, yearPart] = isIso
    ? [parts[2], parts[1], parts[0]]
    : [parts[0], parts[1], parts[2]]
  if (day.length > 2 || month.length > 2 || yearPart.length > 4) return null

  // A two-digit year on a birth date belongs to the past: "90" is 1990, "05" is 2005.
  const year =
    yearPart.length <= 2
      ? String(Number(yearPart) + (Number(yearPart) <= dobToday.getFullYear() % 100 ? 2000 : 1900))
      : yearPart

  return `${day.padStart(2, '0')}${month.padStart(2, '0')}${year}`
}

// The mask only ever appends, so the caret belongs at the end. Rewriting the
// element directly matters when the mask rejected the keystroke: the bound
// value is then unchanged and Vue would leave the stray character on screen.
const syncDobInputEl = (el) => {
  nextTick(() => {
    const target = el || dobInput.value
    if (!target) return
    target.value = dobText.value
    if (document.activeElement === target) {
      target.setSelectionRange(dobText.value.length, dobText.value.length)
    }
  })
}

const onDobInput = (event) => {
  const el = event.target
  // Autofill replaces the whole field rather than typing into it.
  const isWholesale = !event.inputType || event.inputType === 'insertReplacementText'
  const looseDigits = isWholesale ? dobDigitsFromLooseText(el.value) : null

  if (looseDigits) {
    applyDobMask(looseDigits)
    syncDobInputEl(el)
    return
  }

  // A deletion that removed only the auto-inserted "/" must also take the digit
  // it belonged to, otherwise the mask puts the separator straight back.
  const deletedSeparatorOnly =
    event.inputType === 'deleteContentBackward' &&
    String(el.value).replace(/\D/g, '').length === dobText.value.replace(/\D/g, '').length

  applyDobMask(el.value, { trimTrailingDigit: deletedSeparatorOnly })
  syncDobInputEl(el)
}

const onDobPaste = (event) => {
  const digits = dobDigitsFromLooseText(event.clipboardData?.getData('text'))
  if (!digits) return
  event.preventDefault()
  applyDobMask(digits)
  syncDobInputEl(event.target)
}

const toggleDobPanel = (event) => {
  dobPanel.value?.toggle(event)
}

const onDobCalendarSelect = (date) => {
  dobText.value = formatDobText(date)
  kycData.value.dateOfBirth = date
  dobInputError.value = false
  clearValidationError('date_of_birth')
  dobPanel.value?.hide()
}

// Initialize verification status based on user's KYC status
onMounted(async () => {
  // Fetch fresh user profile data to ensure KYC status is up-to-date
  await authStore.fetchUserProfile()

  if (isKycVerified.value) {
    verificationStatus.value = 'verified'
  }
})
</script>

<template>
  <div class="w-full">
    <Toast />
    <div class="flex justify-between items-center mb-8">
      <h1 class="text-3xl font-bold">{{ t('userKYC.title') }}</h1>
      <Tag
        :severity="getStatusSeverity(verificationStatus)"
        :value="getStatusLabel(verificationStatus)"
      />
    </div>

    <!-- Status Info -->
    <div
      v-if="verificationStatus !== 'pending'"
      class="mb-8 p-6 bg-surface-700/50 rounded-lg border-l-4"
      :class="{
        'border-green-500': verificationStatus === 'verified',
        'border-primary-500': verificationStatus === 'in-review',
        'border-red-500': verificationStatus === 'rejected',
      }"
    >
      <div class="flex items-start">
        <i
          :class="[
            'text-3xl mr-4',
            {
              'pi pi-check-circle text-green-400': verificationStatus === 'verified',
              'pi pi-clock text-primary-400': verificationStatus === 'in-review',
              'pi pi-times-circle text-red-400': verificationStatus === 'rejected',
            },
          ]"
        ></i>
        <div>
          <h3 class="text-xl font-semibold mb-2">
            {{
              verificationStatus === 'verified'
                ? t('userKYC.identityVerified')
                : verificationStatus === 'in-review'
                  ? t('userKYC.verificationInProgress')
                  : t('userKYC.verificationRejected')
            }}
          </h3>
          <p class="text-surface-400">
            {{
              verificationStatus === 'verified'
                ? t('userKYC.identityVerifiedDesc')
                : verificationStatus === 'in-review'
                  ? t('userKYC.verificationInProgressDesc')
                  : t('userKYC.verificationRejectedDesc')
            }}
          </p>
        </div>
      </div>
    </div>

    <!-- Steps -->
    <div v-if="!isKycVerified" class="mb-8">
      <Steps :model="steps" :activeStep="currentStep" class="mb-8" />
    </div>

    <!-- Step 1: Personal Information -->
    <section
      v-if="!isKycVerified && currentStep === 0"
      class="mb-8 p-6 bg-surface-700/50 rounded-lg"
    >
      <h2 class="text-xl font-semibold mb-1">{{ t('userKYC.personalInfoTitle') }}</h2>
      <p class="text-surface-400 text-sm mb-6">
        {{ t('userKYC.personalInfoDesc') }}
      </p>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="flex flex-col md:col-span-2">
          <label for="full-name" class="text-sm font-medium mb-2 text-surface-300">{{
            t('userKYC.fullLegalName')
          }}</label>
          <InputText
            id="full-name"
            v-model="kycData.fullName"
            :placeholder="t('userKYC.fullLegalNamePlaceholder')"
            class="bg-surface-800 border-surface-600 text-white"
            :class="{ 'border-red-500': getValidationError('full_name') }"
            @input="clearValidationError('full_name')"
          />
          <small v-if="getValidationError('full_name')" class="text-red-400 mt-1">
            {{ getValidationError('full_name') }}
          </small>
        </div>

        <div class="flex flex-col">
          <label for="dob" class="text-sm font-medium mb-2 text-surface-300">{{
            t('userKYC.dateOfBirth')
          }}</label>
          <div class="flex gap-2">
            <input
              id="dob"
              ref="dobInput"
              :value="dobText"
              type="text"
              inputmode="numeric"
              autocomplete="bday"
              dir="ltr"
              maxlength="10"
              :placeholder="t('userKYC.dobPlaceholder')"
              class="p-inputtext flex-1 min-w-0 bg-surface-800 border-surface-600 text-white"
              :class="{ 'border-red-500': getValidationError('date_of_birth') || dobInputError }"
              @input="onDobInput"
              @paste="onDobPaste"
            />
            <Button
              type="button"
              icon="pi pi-calendar"
              :aria-label="t('userKYC.dateOfBirth')"
              class="shrink-0 bg-surface-800 border-surface-600 text-surface-300"
              @click="toggleDobPanel"
            />
          </div>
          <Popover ref="dobPanel">
            <DatePicker
              :modelValue="kycData.dateOfBirth"
              inline
              :minDate="minDob"
              :maxDate="maxDob"
              @date-select="onDobCalendarSelect"
            />
          </Popover>
          <small v-if="dobInputError" class="text-red-400 mt-1">
            {{ t('userKYC.dobInvalid') }}
          </small>
          <small v-else-if="getValidationError('date_of_birth')" class="text-red-400 mt-1">
            {{ getValidationError('date_of_birth') }}
          </small>
          <small v-else class="text-surface-500 mt-1 text-xs">
            {{ t('userKYC.dobHint') }}
          </small>
        </div>

        <div class="flex flex-col">
          <label for="nationality" class="text-sm font-medium mb-2 text-surface-300">{{
            t('userKYC.nationality')
          }}</label>
          <Dropdown
            id="nationality"
            v-model="kycData.nationality"
            :options="countries"
            optionLabel="name"
            :placeholder="t('userKYC.selectNationality')"
            class="w-full"
            :pt="{
              root: { class: 'bg-surface-800 border-surface-600' },
              input: { class: 'text-white' },
              trigger: { class: 'text-surface-300' },
            }"
          />
        </div>

        <div class="flex flex-col">
          <label for="id-type" class="text-sm font-medium mb-2 text-surface-300">{{
            t('userKYC.idDocumentType')
          }}</label>
          <Dropdown
            id="id-type"
            v-model="kycData.idType"
            :options="idTypes"
            optionLabel="name"
            :placeholder="t('userKYC.selectIdType')"
            class="w-full"
            @change="clearValidationError('id_type')"
            :pt="{
              root: {
                class: [
                  'bg-surface-800 border-surface-600',
                  { 'border-red-500': getValidationError('id_type') },
                ],
              },
              input: { class: 'text-white' },
              trigger: { class: 'text-surface-300' },
            }"
          />
          <small v-if="getValidationError('id_type')" class="text-red-400 mt-1">
            {{ getValidationError('id_type') }}
          </small>
        </div>

        <div class="flex flex-col">
          <label for="id-number" class="text-sm font-medium mb-2 text-surface-300">{{
            t('userKYC.idNumber')
          }}</label>
          <InputText
            id="id-number"
            v-model="kycData.idNumber"
            :placeholder="t('userKYC.idNumberPlaceholder')"
            class="bg-surface-800 border-surface-600 text-white"
            :class="{ 'border-red-500': getValidationError('id_number') }"
            @input="clearValidationError('id_number')"
          />
          <small v-if="getValidationError('id_number')" class="text-red-400 mt-1">
            {{ getValidationError('id_number') }}
          </small>
        </div>

        <div class="flex flex-col md:col-span-2">
          <label for="address" class="text-sm font-medium mb-2 text-surface-300">{{
            t('userKYC.streetAddress')
          }}</label>
          <InputText
            id="address"
            v-model="kycData.address"
            :placeholder="t('userKYC.streetAddressPlaceholder')"
            class="bg-surface-800 border-surface-600 text-white"
          />
        </div>

        <div class="flex flex-col">
          <label for="city" class="text-sm font-medium mb-2 text-surface-300">{{
            t('userKYC.city')
          }}</label>
          <InputText
            id="city"
            v-model="kycData.city"
            :placeholder="t('userKYC.cityPlaceholder')"
            class="bg-surface-800 border-surface-600 text-white"
          />
        </div>

        <div class="flex flex-col">
          <label for="state" class="text-sm font-medium mb-2 text-surface-300">{{
            t('userKYC.state')
          }}</label>
          <InputText
            id="state"
            v-model="kycData.state"
            :placeholder="t('userKYC.statePlaceholder')"
            class="bg-surface-800 border-surface-600 text-white"
          />
        </div>

        <div class="flex flex-col">
          <label for="postal" class="text-sm font-medium mb-2 text-surface-300">{{
            t('userKYC.postalCode')
          }}</label>
          <InputText
            id="postal"
            v-model="kycData.postalCode"
            :placeholder="t('userKYC.postalCodePlaceholder')"
            class="bg-surface-800 border-surface-600 text-white"
          />
        </div>

        <div class="flex flex-col">
          <label for="country" class="text-sm font-medium mb-2 text-surface-300">{{
            t('userKYC.country')
          }}</label>
          <Dropdown
            id="country"
            v-model="kycData.country"
            :options="countries"
            optionLabel="name"
            :placeholder="t('userKYC.selectCountry')"
            class="w-full"
            :pt="{
              root: { class: 'bg-surface-800 border-surface-600' },
              input: { class: 'text-white' },
              trigger: { class: 'text-surface-300' },
            }"
          />
        </div>
      </div>
    </section>

    <!-- Step 2: Document Upload -->
    <section
      v-if="!isKycVerified && currentStep === 1"
      class="mb-8 p-6 bg-surface-700/50 rounded-lg"
    >
      <h2 class="text-xl font-semibold mb-1">{{ t('userKYC.documentUpload') }}</h2>
      <p class="text-surface-400 text-sm mb-6">
        {{ t('userKYC.documentUploadDesc') }}
      </p>

      <div class="space-y-6">
        <!-- ID Document -->
        <div>
          <h3 class="text-lg font-medium mb-2 flex items-center">
            <i class="pi pi-id-card mr-2 text-primary-400"></i>
            {{ t('userKYC.identityDocument') }}
          </h3>
          <p class="text-sm text-surface-400 mb-3">
            {{ t('userKYC.identityDocumentDesc') }}
          </p>
          <FileUpload
            mode="basic"
            accept="image/*,application/pdf"
            :maxFileSize="5000000"
            @select="(e) => onFileUpload(e, 'idDocument')"
            :chooseLabel="t('userKYC.chooseFile')"
            class="w-full"
            :pt="{
              chooseButton: { class: 'bg-primary-600 hover:bg-primary-700 text-on-primary w-full' },
            }"
          />
          <p v-if="kycData.idDocument" class="text-sm text-green-400 mt-2">
            <i class="pi pi-check mr-1"></i>
            {{ t('userKYC.fileUploaded') }}: {{ kycData.idDocument.name }}
          </p>
          <small v-if="getValidationError('id_document')" class="text-red-400 mt-1 block">
            {{ getValidationError('id_document') }}
          </small>
        </div>

        <!-- Proof of Address -->
        <div>
          <h3 class="text-lg font-medium mb-2 flex items-center">
            <i class="pi pi-home mr-2 text-green-400"></i>
            {{ t('userKYC.proofOfAddress') }}
          </h3>
          <p class="text-sm text-surface-400 mb-3">
            {{ t('userKYC.proofOfAddressDesc') }}
          </p>
          <FileUpload
            mode="basic"
            accept="image/*,application/pdf"
            :maxFileSize="5000000"
            @select="(e) => onFileUpload(e, 'proofOfAddress')"
            :chooseLabel="t('userKYC.chooseFile')"
            class="w-full"
            :pt="{
              chooseButton: { class: 'bg-primary-600 hover:bg-primary-700 text-on-primary w-full' },
            }"
          />
          <p v-if="kycData.proofOfAddress" class="text-sm text-green-400 mt-2">
            <i class="pi pi-check mr-1"></i>
            {{ t('userKYC.fileUploaded') }}: {{ kycData.proofOfAddress.name }}
          </p>
          <small v-if="getValidationError('proof_of_address')" class="text-red-400 mt-1 block">
            {{ getValidationError('proof_of_address') }}
          </small>
        </div>

        <!-- Selfie -->
        <div>
          <h3 class="text-lg font-medium mb-2 flex items-center">
            <i class="pi pi-camera mr-2 text-primary-400"></i>
            {{ t('userKYC.selfieWithId') }}
          </h3>
          <p class="text-sm text-surface-400 mb-3">
            {{ t('userKYC.selfieWithIdDesc') }}
          </p>
          <FileUpload
            mode="basic"
            accept="image/*"
            :maxFileSize="5000000"
            @select="(e) => onFileUpload(e, 'selfie')"
            :chooseLabel="t('userKYC.chooseFile')"
            class="w-full"
            :pt="{
              chooseButton: { class: 'bg-primary-600 hover:bg-primary-700 text-on-primary w-full' },
            }"
          />
          <p v-if="kycData.selfie" class="text-sm text-green-400 mt-2">
            <i class="pi pi-check mr-1"></i>
            {{ t('userKYC.fileUploaded') }}: {{ kycData.selfie.name }}
          </p>
          <small v-if="getValidationError('selfie')" class="text-red-400 mt-1 block">
            {{ getValidationError('selfie') }}
          </small>
        </div>
      </div>
    </section>

    <!-- Step 3: Review & Submit -->
    <section
      v-if="!isKycVerified && currentStep === 2"
      class="mb-8 p-6 bg-surface-700/50 rounded-lg"
    >
      <h2 class="text-xl font-semibold mb-1">{{ t('userKYC.reviewSubmit') }}</h2>
      <p class="text-surface-400 text-sm mb-6">
        {{ t('userKYC.reviewSubmitDesc') }}
      </p>

      <div class="space-y-4">
        <div class="p-4 bg-surface-800/50 rounded">
          <h3 class="font-medium mb-3 text-primary-400">{{ t('userKYC.personalInfoTitle') }}</h3>
          <div class="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span class="text-surface-400">{{ t('userKYC.fullName') }}:</span>
              <span class="ml-2">{{ kycData.fullName || t('userKYC.notProvided') }}</span>
            </div>
            <div>
              <span class="text-surface-400">{{ t('userKYC.dateOfBirth') }}:</span>
              <span class="ml-2">{{ dobText || t('userKYC.notProvided') }}</span>
            </div>
            <div>
              <span class="text-surface-400">{{ t('userKYC.nationality') }}:</span>
              <span class="ml-2">{{ kycData.nationality?.name || t('userKYC.notProvided') }}</span>
            </div>
            <div>
              <span class="text-surface-400">{{ t('userKYC.idType') }}:</span>
              <span class="ml-2">{{ kycData.idType?.name || t('userKYC.notProvided') }}</span>
            </div>
            <div class="col-span-2">
              <span class="text-surface-400">{{ t('userKYC.address') }}:</span>
              <span class="ml-2">{{ kycData.address || t('userKYC.notProvided') }}</span>
            </div>
          </div>
        </div>

        <div class="p-4 bg-surface-800/50 rounded">
          <h3 class="font-medium mb-3 text-green-400">{{ t('userKYC.uploadedDocuments') }}</h3>
          <div class="space-y-2 text-sm">
            <div class="flex items-center">
              <i
                :class="[
                  kycData.idDocument
                    ? 'pi pi-check-circle text-green-400'
                    : 'pi pi-times-circle text-red-400',
                  'mr-2',
                ]"
              ></i>
              <span
                >{{ t('userKYC.identityDocument') }}
                {{
                  kycData.idDocument ? '- ' + kycData.idDocument.name : t('userKYC.notUploaded')
                }}</span
              >
            </div>
            <div class="flex items-center">
              <i
                :class="[
                  kycData.proofOfAddress
                    ? 'pi pi-check-circle text-green-400'
                    : 'pi pi-times-circle text-red-400',
                  'mr-2',
                ]"
              ></i>
              <span
                >{{ t('userKYC.proofOfAddress') }}
                {{
                  kycData.proofOfAddress
                    ? '- ' + kycData.proofOfAddress.name
                    : t('userKYC.notUploaded')
                }}</span
              >
            </div>
            <div class="flex items-center">
              <i
                :class="[
                  kycData.selfie
                    ? 'pi pi-check-circle text-green-400'
                    : 'pi pi-times-circle text-red-400',
                  'mr-2',
                ]"
              ></i>
              <span
                >{{ t('userKYC.selfieWithId') }}
                {{ kycData.selfie ? '- ' + kycData.selfie.name : t('userKYC.notUploaded') }}</span
              >
            </div>
          </div>
        </div>

        <div class="p-4 bg-primary-900/20 border border-primary-500/50 rounded">
          <div class="flex items-start">
            <i class="pi pi-info-circle text-primary-400 mr-3 mt-1"></i>
            <div class="text-sm text-surface-300">
              <p class="font-medium mb-1">{{ t('userKYC.importantInformation') }}</p>
              <ul class="list-disc list-inside space-y-1 text-surface-400">
                <li>{{ t('userKYC.infoProcessingTime') }}</li>
                <li>{{ t('userKYC.infoEmailNotification') }}</li>
                <li>{{ t('userKYC.infoClearDocuments') }}</li>
                <li>{{ t('userKYC.infoMatchDocuments') }}</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Navigation Buttons -->
    <div v-if="!isKycVerified" class="flex justify-between pt-4 border-t border-surface-700">
      <Button
        v-if="currentStep > 0"
        :label="t('userKYC.previous')"
        @click="prevStep"
        class="p-button-text text-surface-400 hover:text-white"
        icon="pi pi-arrow-left"
      />
      <div v-else></div>

      <Button
        v-if="currentStep < 2"
        :label="t('userKYC.next')"
        @click="nextStep"
        class="bg-primary-600 hover:bg-primary-700 text-on-primary font-semibold"
        iconPos="right"
        icon="pi pi-arrow-right"
      />
      <Button
        v-else
        :label="isSubmitting ? t('userKYC.submitting') : t('userKYC.submitForVerification')"
        @click="submitVerification"
        :disabled="isSubmitting"
        :loading="isSubmitting"
        class="bg-primary-600 hover:bg-primary-700 text-on-primary font-semibold"
        icon="pi pi-check"
      />
    </div>
  </div>
</template>

<style scoped>
:deep(.p-fileupload-choose) {
  width: 100%;
}
:deep(.p-steps .p-steps-item.p-highlight .p-steps-number) {
  background-color: #2563eb;
  color: white;
}
:deep(.p-steps .p-steps-item .p-steps-number) {
  background-color: #374151;
  color: #9ca3af;
}
:deep(.p-calendar) {
  width: 100%;
}
:deep(.p-calendar-w-btn .p-datepicker-trigger) {
  background-color: #374151;
  border-color: #4b5563;
}
</style>
