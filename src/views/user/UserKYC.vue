<script setup>
import Dropdown from 'primevue/dropdown'
import FileUpload from 'primevue/fileupload'
import DatePicker from 'primevue/datepicker'
import Popover from 'primevue/popover'
import { useToast } from 'primevue/usetoast'
import { useI18n } from 'vue-i18n'
import { ref, onMounted, computed, nextTick, watch } from 'vue'
import { useIsDesktop } from '@/composables/useBreakpoint'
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

// ---------------------------------------------------------------------------
// Design v2 — presentation only. Steps, fields, uploads and messages above
// are unchanged; this is how they are shown.
// ---------------------------------------------------------------------------
const isDesktop = useIsDesktop()

// The status pill uses the same severity as the old tag
const STATUS_PILL = {
  warning: 'ds-pill-warn',
  info: 'ds-pill-accent',
  success: 'ds-pill-up',
  danger: 'ds-pill-down',
}
const statusPill = computed(() => STATUS_PILL[getStatusSeverity(verificationStatus.value)] || '')

// Steps slide in the direction of travel; the step list comes back into view
const stepTransition = ref('ds-slide-next')
const stepsTop = ref(null)
watch(currentStep, (next, prev) => {
  stepTransition.value = next >= prev ? 'ds-slide-next' : 'ds-slide-prev'
  nextTick(() => {
    const el = stepsTop.value
    if (!el) return
    const top = el.getBoundingClientRect().top
    if (top < 80) window.scrollTo({ top: window.scrollY + top - 80, behavior: 'smooth' })
  })
})

const documents = computed(() => [
  {
    field: 'idDocument',
    error: 'id_document',
    title: t('userKYC.identityDocument'),
    desc: t('userKYC.identityDocumentDesc'),
    icon: 'ph-identification-card',
    accept: 'image/*,application/pdf',
  },
  {
    field: 'proofOfAddress',
    error: 'proof_of_address',
    title: t('userKYC.proofOfAddress'),
    desc: t('userKYC.proofOfAddressDesc'),
    icon: 'ph-file-text',
    accept: 'image/*,application/pdf',
  },
  {
    field: 'selfie',
    error: 'selfie',
    title: t('userKYC.selfieWithId'),
    desc: t('userKYC.selfieWithIdDesc'),
    icon: 'ph-camera',
    accept: 'image/*',
  },
])
</script>

<template>
  <div class="kyc" :class="{ 'is-desk': isDesktop }">
    <header class="kyc-head">
      <h1 v-if="isDesktop" class="ds-h1">{{ t('userKYC.title') }}</h1>
      <span class="ds-pill" :class="statusPill">{{ getStatusLabel(verificationStatus) }}</span>
    </header>

    <!-- Verified -->
    <section v-if="verificationStatus === 'verified'" class="ds-card kyc-result">
      <span class="kyc-result-mark"><i class="ph-fill ph-seal-check"></i></span>
      <h2 class="kyc-result-title">{{ t('userKYC.identityVerified') }}</h2>
      <p class="kyc-result-text">{{ t('userKYC.identityVerifiedDesc') }}</p>
    </section>
    <!-- In review / rejected -->
    <div
      v-else-if="verificationStatus !== 'pending'"
      class="ds-banner kyc-status"
      :class="verificationStatus === 'rejected' ? 'ds-danger' : 'ds-info'"
      role="status"
    >
      <i
        :class="['ph', verificationStatus === 'rejected' ? 'ph-x-circle' : 'ph-hourglass-medium']"
      ></i>
      <div>
        <div class="ds-banner-title">
          {{
            verificationStatus === 'in-review'
              ? t('userKYC.verificationInProgress')
              : t('userKYC.verificationRejected')
          }}
        </div>
        <div class="ds-banner-text">
          {{
            verificationStatus === 'in-review'
              ? t('userKYC.verificationInProgressDesc')
              : t('userKYC.verificationRejectedDesc')
          }}
        </div>
      </div>
    </div>

    <template v-if="!isKycVerified">
      <!-- Steps -->
      <div ref="stepsTop" class="kyc-steps">
        <ol class="kyc-steps-row">
          <li
            v-for="(step, i) in steps"
            :key="i"
            class="kyc-step"
            :class="{ 'is-on': i <= currentStep }"
            :aria-current="i === currentStep ? 'step' : undefined"
          >
            <b>{{ i + 1 }}</b
            ><span>{{ step.label }}</span>
          </li>
        </ol>
        <div class="ds-progress kyc-progress">
          <span :style="{ '--v': (currentStep + 1) / steps.length }"></span>
        </div>
      </div>

      <div class="ds-swap-area kyc-swap">
        <Transition :name="stepTransition">
          <!-- Step 1: personal information -->
          <section v-if="currentStep === 0" key="s0" class="kyc-pane">
            <div class="kyc-intro">
              <h2 class="ds-section-title">{{ t('userKYC.personalInfoTitle') }}</h2>
              <p class="kyc-desc">{{ t('userKYC.personalInfoDesc') }}</p>
            </div>

            <div class="kyc-grid">
              <div class="ds-field is-wide">
                <label for="full-name" class="ds-field-label">{{
                  t('userKYC.fullLegalName')
                }}</label>
                <div
                  class="ds-input-wrap"
                  :class="{ 'is-invalid': getValidationError('full_name') }"
                >
                  <input
                    id="full-name"
                    v-model="kycData.fullName"
                    class="ds-input"
                    autocomplete="name"
                    :placeholder="t('userKYC.fullLegalNamePlaceholder')"
                    @input="clearValidationError('full_name')"
                  />
                </div>
                <p v-if="getValidationError('full_name')" class="ds-field-error">
                  <i class="ph ph-warning-circle"></i>{{ getValidationError('full_name') }}
                </p>
              </div>

              <div class="ds-field">
                <label for="dob" class="ds-field-label">{{ t('userKYC.dateOfBirth') }}</label>
                <div
                  class="ds-input-wrap kyc-dob"
                  :class="{ 'is-invalid': getValidationError('date_of_birth') || dobInputError }"
                >
                  <input
                    id="dob"
                    ref="dobInput"
                    :value="dobText"
                    type="text"
                    inputmode="numeric"
                    autocomplete="bday"
                    dir="ltr"
                    maxlength="10"
                    class="ds-input"
                    :placeholder="t('userKYC.dobPlaceholder')"
                    @input="onDobInput"
                    @paste="onDobPaste"
                  />
                  <button
                    type="button"
                    class="ds-icon-btn ds-sm"
                    :aria-label="t('userKYC.dateOfBirth')"
                    @click="toggleDobPanel"
                  >
                    <i class="ph ph-calendar-blank"></i>
                  </button>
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
                <p v-if="dobInputError" class="ds-field-error">
                  <i class="ph ph-warning-circle"></i>{{ t('userKYC.dobInvalid') }}
                </p>
                <p v-else-if="getValidationError('date_of_birth')" class="ds-field-error">
                  <i class="ph ph-warning-circle"></i>{{ getValidationError('date_of_birth') }}
                </p>
                <p v-else class="ds-field-help">{{ t('userKYC.dobHint') }}</p>
              </div>

              <div class="ds-field">
                <span id="nationality-label" class="ds-field-label">{{
                  t('userKYC.nationality')
                }}</span>
                <Dropdown
                  v-model="kycData.nationality"
                  input-id="nationality"
                  :options="countries"
                  option-label="name"
                  filter
                  :filter-fields="['name']"
                  :placeholder="t('userKYC.selectNationality')"
                  class="ds-select"
                  overlay-class="ds-select-overlay"
                  aria-labelledby="nationality-label"
                />
              </div>

              <div class="ds-field">
                <span id="id-type-label" class="ds-field-label">{{
                  t('userKYC.idDocumentType')
                }}</span>
                <Dropdown
                  v-model="kycData.idType"
                  input-id="id-type"
                  :options="idTypes"
                  option-label="name"
                  :placeholder="t('userKYC.selectIdType')"
                  class="ds-select"
                  :class="{ 'is-invalid': getValidationError('id_type') }"
                  overlay-class="ds-select-overlay"
                  aria-labelledby="id-type-label"
                  @change="clearValidationError('id_type')"
                />
                <p v-if="getValidationError('id_type')" class="ds-field-error">
                  <i class="ph ph-warning-circle"></i>{{ getValidationError('id_type') }}
                </p>
              </div>

              <div class="ds-field">
                <label for="id-number" class="ds-field-label">{{ t('userKYC.idNumber') }}</label>
                <div
                  class="ds-input-wrap"
                  :class="{ 'is-invalid': getValidationError('id_number') }"
                >
                  <input
                    id="id-number"
                    v-model="kycData.idNumber"
                    class="ds-input"
                    :placeholder="t('userKYC.idNumberPlaceholder')"
                    @input="clearValidationError('id_number')"
                  />
                </div>
                <p v-if="getValidationError('id_number')" class="ds-field-error">
                  <i class="ph ph-warning-circle"></i>{{ getValidationError('id_number') }}
                </p>
              </div>

              <div class="ds-field is-wide">
                <label for="address" class="ds-field-label">{{ t('userKYC.streetAddress') }}</label>
                <div class="ds-input-wrap">
                  <input
                    id="address"
                    v-model="kycData.address"
                    class="ds-input"
                    autocomplete="street-address"
                    :placeholder="t('userKYC.streetAddressPlaceholder')"
                  />
                </div>
              </div>

              <div class="ds-field">
                <label for="city" class="ds-field-label">{{ t('userKYC.city') }}</label>
                <div class="ds-input-wrap">
                  <input
                    id="city"
                    v-model="kycData.city"
                    class="ds-input"
                    autocomplete="address-level2"
                    :placeholder="t('userKYC.cityPlaceholder')"
                  />
                </div>
              </div>

              <div class="ds-field">
                <label for="state" class="ds-field-label">{{ t('userKYC.state') }}</label>
                <div class="ds-input-wrap">
                  <input
                    id="state"
                    v-model="kycData.state"
                    class="ds-input"
                    autocomplete="address-level1"
                    :placeholder="t('userKYC.statePlaceholder')"
                  />
                </div>
              </div>

              <div class="ds-field">
                <label for="postal" class="ds-field-label">{{ t('userKYC.postalCode') }}</label>
                <div class="ds-input-wrap">
                  <input
                    id="postal"
                    v-model="kycData.postalCode"
                    class="ds-input"
                    autocomplete="postal-code"
                    :placeholder="t('userKYC.postalCodePlaceholder')"
                  />
                </div>
              </div>

              <div class="ds-field">
                <span id="country-label" class="ds-field-label">{{ t('userKYC.country') }}</span>
                <Dropdown
                  v-model="kycData.country"
                  input-id="country"
                  :options="countries"
                  option-label="name"
                  filter
                  :filter-fields="['name']"
                  :placeholder="t('userKYC.selectCountry')"
                  class="ds-select"
                  overlay-class="ds-select-overlay"
                  aria-labelledby="country-label"
                />
              </div>
            </div>
          </section>

          <!-- Step 2: documents -->
          <section v-else-if="currentStep === 1" key="s1" class="kyc-pane">
            <div class="kyc-intro">
              <h2 class="ds-section-title">{{ t('userKYC.documentUpload') }}</h2>
              <p class="kyc-desc">{{ t('userKYC.documentUploadDesc') }}</p>
            </div>

            <div class="kyc-docs">
              <div
                v-for="doc in documents"
                :key="doc.field"
                class="ds-card kyc-doc"
                :class="{
                  'has-file': kycData[doc.field],
                  'is-invalid': getValidationError(doc.error),
                }"
              >
                <span class="kyc-doc-icon">
                  <i :class="['ph', kycData[doc.field] ? 'ph-check' : doc.icon]"></i>
                </span>
                <span class="kyc-doc-main">
                  <span class="kyc-doc-title">{{ doc.title }}</span>
                  <span class="kyc-doc-sub">
                    <template v-if="kycData[doc.field]"
                      >{{ t('userKYC.fileUploaded') }}:
                      <bdi>{{ kycData[doc.field].name }}</bdi></template
                    >
                    <template v-else>{{ doc.desc }}</template>
                  </span>
                </span>
                <FileUpload
                  mode="basic"
                  :accept="doc.accept"
                  :maxFileSize="5000000"
                  :chooseLabel="kycData[doc.field] ? t('common.edit') : t('userKYC.chooseFile')"
                  choose-icon="ph ph-upload-simple"
                  @select="(e) => onFileUpload(e, doc.field)"
                >
                  <template #filelabel><span></span></template>
                </FileUpload>
                <p v-if="getValidationError(doc.error)" class="ds-field-error kyc-doc-error">
                  <i class="ph ph-warning-circle"></i>{{ getValidationError(doc.error) }}
                </p>
              </div>
            </div>
          </section>

          <!-- Step 3: review and submit -->
          <section v-else key="s2" class="kyc-pane">
            <div class="kyc-intro">
              <h2 class="ds-section-title">{{ t('userKYC.reviewSubmit') }}</h2>
              <p class="kyc-desc">{{ t('userKYC.reviewSubmitDesc') }}</p>
            </div>

            <div class="kyc-review">
              <section class="ds-card kyc-review-card">
                <h3 class="kyc-review-title">{{ t('userKYC.personalInfoTitle') }}</h3>
                <dl class="kyc-kvs">
                  <div class="ds-kv">
                    <dt>{{ t('userKYC.fullName') }}</dt>
                    <dd :class="{ 'ds-t-3': !kycData.fullName }">
                      <bdi>{{ kycData.fullName || t('userKYC.notProvided') }}</bdi>
                    </dd>
                  </div>
                  <div class="ds-kv">
                    <dt>{{ t('userKYC.dateOfBirth') }}</dt>
                    <dd :class="dobText ? 'ds-ltr' : 'ds-t-3'">
                      {{ dobText || t('userKYC.notProvided') }}
                    </dd>
                  </div>
                  <div class="ds-kv">
                    <dt>{{ t('userKYC.nationality') }}</dt>
                    <dd :class="{ 'ds-t-3': !kycData.nationality }">
                      {{ kycData.nationality?.name || t('userKYC.notProvided') }}
                    </dd>
                  </div>
                  <div class="ds-kv">
                    <dt>{{ t('userKYC.idType') }}</dt>
                    <dd :class="{ 'ds-t-3': !kycData.idType }">
                      {{ kycData.idType?.name || t('userKYC.notProvided') }}
                    </dd>
                  </div>
                  <div class="ds-kv">
                    <dt>{{ t('userKYC.address') }}</dt>
                    <dd :class="{ 'ds-t-3': !kycData.address }">
                      <bdi>{{ kycData.address || t('userKYC.notProvided') }}</bdi>
                    </dd>
                  </div>
                </dl>
              </section>

              <section class="ds-card kyc-review-card">
                <h3 class="kyc-review-title">{{ t('userKYC.uploadedDocuments') }}</h3>
                <ul class="kyc-review-docs">
                  <li
                    v-for="doc in documents"
                    :key="doc.field"
                    :class="{ 'is-ok': kycData[doc.field] }"
                  >
                    <i
                      :class="['ph-fill', kycData[doc.field] ? 'ph-check-circle' : 'ph-x-circle']"
                    ></i>
                    <span class="kyc-review-doc-main">
                      <span>{{ doc.title }}</span>
                      <small v-if="kycData[doc.field]"
                        ><bdi>{{ kycData[doc.field].name }}</bdi></small
                      >
                      <small v-else>{{ t('userKYC.notUploaded') }}</small>
                    </span>
                  </li>
                </ul>
              </section>
            </div>

            <div class="ds-banner ds-info">
              <i class="ph ph-info"></i>
              <div>
                <div class="ds-banner-title">{{ t('userKYC.importantInformation') }}</div>
                <ul class="kyc-info">
                  <li>{{ t('userKYC.infoProcessingTime') }}</li>
                  <li>{{ t('userKYC.infoEmailNotification') }}</li>
                  <li>{{ t('userKYC.infoClearDocuments') }}</li>
                  <li>{{ t('userKYC.infoMatchDocuments') }}</li>
                </ul>
              </div>
            </div>
          </section>
        </Transition>
      </div>

      <!-- Previous / next / submit -->
      <div class="kyc-nav" :class="{ 'is-single': currentStep === 0 }">
        <button
          v-if="currentStep > 0"
          type="button"
          class="ds-btn ds-btn-secondary ds-btn-lg"
          @click="prevStep"
        >
          <i class="ph ph-arrow-left ds-flip-rtl"></i>
          <span class="ds-btn-label">{{ t('userKYC.previous') }}</span>
        </button>
        <button
          v-if="currentStep < 2"
          type="button"
          class="ds-btn ds-btn-primary ds-btn-lg"
          @click="nextStep"
        >
          <span class="ds-btn-label">{{ t('userKYC.next') }}</span>
          <i class="ph ph-arrow-right ds-flip-rtl"></i>
        </button>
        <button
          v-else
          type="button"
          class="ds-btn ds-btn-primary ds-btn-lg"
          :class="{ 'is-loading': isSubmitting }"
          :disabled="isSubmitting"
          @click="submitVerification"
        >
          <i class="ph ph-check"></i>
          <span class="ds-btn-label">{{
            isSubmitting ? t('userKYC.submitting') : t('userKYC.submitForVerification')
          }}</span>
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
/* ======================== App layout ======================== */
.kyc {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 8px var(--gutter) 0;
}
.kyc-head {
  display: flex;
  align-items: center;
  gap: 12px;
}

/* Verified */
.kyc-result {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 32px 20px;
}
.kyc-result-mark {
  width: 72px;
  height: 72px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--up-soft);
  color: var(--up);
  font-size: 38px;
}
.kyc-result-title {
  margin-top: 16px;
  font-size: 20px;
  font-weight: 650;
  letter-spacing: -0.015em;
}
.kyc-result-text {
  max-width: 44ch;
  margin-top: 6px;
  font-size: 14px;
  color: var(--text-2);
}

/* Steps */
.kyc-steps-row {
  display: flex;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.kyc-step {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 550;
  color: var(--text-3);
  transition: color var(--d-base) ease;
}
.kyc-step > span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.kyc-step b {
  flex: none;
  width: 22px;
  height: 22px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--fill-strong);
  font-size: 11.5px;
  font-weight: 700;
  transition:
    background-color var(--d-base) ease,
    color var(--d-base) ease;
}
.kyc-step.is-on {
  color: var(--text);
}
.kyc-step.is-on b {
  background: var(--accent);
  color: var(--on-accent);
}
.kyc-progress {
  margin-top: 12px;
}
[dir='rtl'] .kyc-progress > span {
  transform-origin: 100% 50%;
}

/* Panes */
.kyc-pane {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.kyc-intro .ds-section-title {
  margin: 0;
}
.kyc-desc {
  margin-top: 4px;
  font-size: 13px;
  color: var(--text-2);
}
.kyc-grid {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.kyc-dob {
  padding-inline-end: 6px;
}
[dir='rtl'] .kyc-dob .ds-input {
  text-align: right;
}

/* Documents */
.kyc-docs {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.kyc-doc {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 4px 12px;
  padding: 14px;
  border: 1.5px dashed var(--line-strong);
  box-shadow: none;
  transition:
    border-color var(--d-fast) ease,
    background-color var(--d-fast) ease;
}
.kyc-doc.has-file {
  border-style: solid;
  border-color: color-mix(in srgb, var(--up) 45%, transparent);
}
.kyc-doc.is-invalid {
  border-color: var(--down);
}
.kyc-doc-icon {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: 12px;
  background: var(--fill);
  color: var(--text-2);
  font-size: 21px;
}
.kyc-doc.has-file .kyc-doc-icon {
  background: var(--up-soft);
  color: var(--up);
}
.kyc-doc-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.kyc-doc-title {
  font-size: 15px;
  font-weight: 600;
}
.kyc-doc-sub {
  font-size: 12.5px;
  color: var(--text-3);
  overflow-wrap: anywhere;
}
/* PrimeVue FileUpload (basic): its button joins the row, its messages go below.
   (FileUpload's own class prop goes to its button, so the root is matched here.) */
.kyc-doc :deep(.p-fileupload-basic) {
  display: contents;
}
/* phones: the button sits under the text; website: at the end of the row */
.kyc-doc :deep(.p-fileupload-basic-content) {
  display: flex;
  grid-column: 2;
  margin-top: 6px;
}
.kyc.is-desk .kyc-doc {
  grid-template-columns: auto minmax(0, 1fr) auto;
}
.kyc.is-desk .kyc-doc :deep(.p-fileupload-basic-content) {
  grid-column: auto;
  margin-top: 0;
}
.kyc-doc :deep(.p-button.p-fileupload-choose-button) {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 14px;
  border: 0;
  border-radius: var(--r-pill);
  background: var(--accent-soft);
  color: var(--accent-text);
  font: inherit;
  font-size: 13.5px;
  font-weight: 600;
  box-shadow: none;
}
.kyc-doc :deep(.p-button.p-fileupload-choose-button:not(:disabled):hover) {
  background: color-mix(in srgb, var(--accent) 22%, transparent);
  color: var(--accent-text);
}
.kyc-doc :deep(.p-fileupload-choose-button .p-button-label) {
  font-weight: 600;
}
.kyc-doc :deep(.p-message) {
  grid-column: 1 / -1;
  order: 10;
  margin: 8px 0 0;
  border-radius: 12px;
}
.kyc-doc :deep(.p-message .p-message-text) {
  font-size: 13px;
  font-weight: 500;
  line-height: 1.4;
}
.kyc-doc :deep(.p-fileupload-basic-content input[type='file']) {
  display: none;
}
.kyc-doc-error {
  grid-column: 1 / -1;
  margin-top: 6px;
}

/* Review */
.kyc-review {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.kyc-review-card {
  padding: 14px 16px 6px;
  box-shadow: none;
}
.kyc-review-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-2);
}
.kyc-kvs {
  margin: 4px 0 0;
}
.kyc-kvs dd {
  max-width: 60%;
  overflow-wrap: anywhere;
}
.kyc-review-docs {
  display: flex;
  flex-direction: column;
  margin: 4px 0 0;
  padding: 0;
  list-style: none;
}
.kyc-review-docs li {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 0;
  font-size: 14px;
}
.kyc-review-docs li + li {
  border-top: 1px solid var(--line);
}
.kyc-review-docs li i {
  flex: none;
  margin-top: 1px;
  font-size: 18px;
  color: var(--down);
}
.kyc-review-docs li.is-ok i {
  color: var(--up);
}
.kyc-review-doc-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.kyc-review-doc-main small {
  font-size: 12.5px;
  color: var(--text-3);
  overflow-wrap: anywhere;
}
.kyc-info {
  margin: 6px 0 0;
  padding-inline-start: 18px;
  font-size: 13px;
  color: var(--text-2);
}
.kyc-info li + li {
  margin-top: 4px;
}

/* Navigation */
.kyc-nav {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  padding-top: 4px;
}
.kyc-nav.is-single {
  grid-template-columns: minmax(0, 1fr);
}

/* ======================== Website layout ======================== */
.kyc.is-desk {
  padding: 0;
}
.kyc.is-desk .kyc-head {
  justify-content: space-between;
  margin-bottom: 4px;
}
.kyc.is-desk .kyc-swap {
  padding: 24px 26px;
  border-radius: var(--r-card);
  background: var(--bg-raised);
  border: 1px solid var(--line);
  box-shadow: var(--shadow-card);
}
html:not(.dark) .kyc.is-desk .kyc-swap {
  border-color: rgb(16 20 28 / 0.05);
}
.kyc.is-desk .kyc-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px 20px;
}
.kyc.is-desk .kyc-grid .is-wide {
  grid-column: 1 / -1;
}
.kyc.is-desk .kyc-review {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
}
.kyc.is-desk .kyc-review-card {
  background: var(--fill);
  border-color: transparent;
}
.kyc.is-desk .kyc-nav {
  display: flex;
  justify-content: space-between;
}
.kyc.is-desk .kyc-nav.is-single {
  justify-content: flex-end;
}
</style>
