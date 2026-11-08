<script setup>
import { ref, computed, onMounted } from 'vue'
import Button from 'primevue/button'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import FileUpload from 'primevue/fileupload'
import { useToast } from 'primevue/usetoast'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const toast = useToast()

const loading = ref(false)
const loadingMethods = ref(false)
const submitting = ref(false)

const paymentMethods = ref([])
const selectedMethod = ref(null)
const step = ref(1)

const depositForm = ref({
  amount: null,
  payment_proof: null,
  txn_id: '',
})

const fetchPaymentMethods = async () => {
  loadingMethods.value = true
  try {
    const resp = await window.API.get('/payment-methods')
    const data = resp.data
    if (data.success && Array.isArray(data.data)) {
      paymentMethods.value = data.data
    } else {
      paymentMethods.value = []
    }
  } catch (e) {
    console.error('Failed to load payment methods:', e)
    toast.add({
      severity: 'error',
      summary: t('userDeposit.error'),
      detail: t('userDeposit.failedToLoadMethods'),
      life: 3000,
    })
  } finally {
    loadingMethods.value = false
  }
}

onMounted(fetchPaymentMethods)

const selectMethod = (method) => {
  selectedMethod.value = method
}

const goToNext = () => {
  if (!selectedMethod.value) {
    toast.add({
      severity: 'warn',
      summary: t('userDeposit.selectMethodTitle'),
      detail: t('userDeposit.selectMethodDetail'),
      life: 3000,
    })
    return
  }
  step.value = 2
  setTimeout(() => {
    document
      .getElementById('deposit-details')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, 50)
}

const goBack = () => {
  step.value = 1
  setTimeout(() => {
    document
      .getElementById('methods-section')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, 50)
}

const copyToClipboard = async (text) => {
  if (!text) return
  try {
    await navigator.clipboard.writeText(String(text))
    toast.add({
      severity: 'success',
      summary: t('userDeposit.copied'),
      detail: t('userDeposit.copiedToClipboard'),
      life: 1500,
    })
  } catch {
    toast.add({
      severity: 'error',
      summary: t('userDeposit.error'),
      detail: t('userDeposit.failedToCopy'),
      life: 2000,
    })
  }
}

const onFileSelect = (event) => {
  depositForm.value.payment_proof = event.files[0]
}

const removeFile = () => {
  depositForm.value.payment_proof = null
}

const fileLabel = computed(() => depositForm.value.payment_proof?.name || '')

// A field holding a payment link is rendered as a "Pay Now" button that opens
// the link, instead of a copyable raw-text row. Admins can set the field type
// to "url", but links usually arrive in plain "text" fields, so the value is
// what decides. Only http(s) is accepted (a scheme-less "www." value is
// upgraded), so unsafe URLs such as javascript: are never linked.
const payLinkHref = (value) => {
  if (typeof value !== 'string') return null
  const raw = value.trim()
  if (!raw) return null
  const withScheme = /^www\./i.test(raw) ? `https://${raw}` : raw
  return /^https?:\/\/\S+$/i.test(withScheme) ? withScheme : null
}

const isPayLink = (field) => payLinkHref(field?.value) !== null

const payLinks = computed(() =>
  (selectedMethod.value?.fields || [])
    .filter(isPayLink)
    .map((field) => ({ key: field.key, label: field.label, href: payLinkHref(field.value) })),
)
const infoFields = computed(() => (selectedMethod.value?.fields || []).filter((f) => !isPayLink(f)))

const canSubmit = computed(
  () =>
    selectedMethod.value &&
    depositForm.value.amount &&
    depositForm.value.amount > 0 &&
    depositForm.value.payment_proof,
)

const submitDeposit = async () => {
  if (!canSubmit.value) {
    toast.add({
      severity: 'warn',
      summary: t('userDeposit.missingInfo'),
      detail: t('userDeposit.fillAmountProof'),
      life: 3000,
    })
    return
  }

  submitting.value = true
  loading.value = true

  try {
    const formData = new FormData()
    formData.append('payment_method_id', selectedMethod.value.id)
    formData.append('amount', depositForm.value.amount)
    formData.append('payment_proof', depositForm.value.payment_proof)
    if (depositForm.value.txn_id) formData.append('txn_id', depositForm.value.txn_id)

    const resp = await window.API.post('/request-deposit', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })

    const data = resp.data

    if (data.status === 'failed' || data.success === false) {
      toast.add({
        severity: 'error',
        summary: t('userDeposit.error'),
        detail: data.message || t('userDeposit.failedToSubmit'),
        life: 4000,
      })
    } else {
      toast.add({
        severity: 'success',
        summary: t('userDeposit.success'),
        detail: data.message || t('userDeposit.submitSuccess'),
        life: 5000,
      })

      depositForm.value = { amount: null, payment_proof: null, txn_id: '' }
      selectedMethod.value = null
      step.value = 1
    }
  } catch (e) {
    console.error('Deposit error:', e)
    toast.add({
      severity: 'error',
      summary: t('userDeposit.error'),
      detail: e.response?.data?.message || t('userDeposit.errorSubmitting'),
      life: 4000,
    })
  } finally {
    submitting.value = false
    loading.value = false
  }
}
</script>

<template>
  <div class="w-full">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8">
      <div>
        <h1 class="text-3xl font-bold text-white">
          {{ t('userDeposit.title') || 'Deposit Funds' }}
        </h1>
        <p class="text-sm text-surface-400 mt-1">
          {{ t('userDeposit.subtitle') }}
        </p>
        <router-link
          :to="{ name: 'user.withdraw' }"
          class="inline-block mt-2 text-xs text-surface-500 hover:text-surface-300 transition-colors"
        >
          {{ t('userDeposit.withdrawInstead') }}
        </router-link>
      </div>

      <!-- Step Indicator -->
      <div class="flex items-center gap-2">
        <div
          class="flex items-center gap-2 px-3 py-2 rounded-lg transition-all"
          :class="step === 1 ? 'bg-primary-600/20 ring-1 ring-primary-500' : 'bg-surface-800/60'"
        >
          <span
            class="w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold"
            :class="
              step === 1 ? 'bg-primary-500 text-on-primary' : 'bg-surface-600 text-surface-300'
            "
          >
            1
          </span>
          <span class="text-sm" :class="step === 1 ? 'text-white font-medium' : 'text-surface-400'">
            {{ t('userDeposit.stepMethod') }}
          </span>
        </div>
        <i class="pi pi-angle-right text-surface-500"></i>
        <div
          class="flex items-center gap-2 px-3 py-2 rounded-lg transition-all"
          :class="step === 2 ? 'bg-primary-600/20 ring-1 ring-primary-500' : 'bg-surface-800/60'"
        >
          <span
            class="w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold"
            :class="
              step === 2 ? 'bg-primary-500 text-on-primary' : 'bg-surface-600 text-surface-300'
            "
          >
            2
          </span>
          <span class="text-sm" :class="step === 2 ? 'text-white font-medium' : 'text-surface-400'">
            {{ t('userDeposit.stepDetails') }}
          </span>
        </div>
      </div>
    </div>

    <!-- STEP 1: Payment Methods -->
    <section v-if="step === 1" id="methods-section">
      <div class="mb-4 flex items-center justify-between">
        <h2 class="text-xl font-semibold text-white">
          {{ t('userDeposit.selectPaymentMethod') || 'Select a Payment Method' }}
        </h2>
        <span v-if="paymentMethods.length" class="text-xs text-surface-400">
          {{ t('userDeposit.methodsAvailable', { count: paymentMethods.length }) }}
        </span>
      </div>

      <!-- Loading -->
      <div v-if="loadingMethods" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <div
          v-for="n in 3"
          :key="n"
          class="h-40 rounded-2xl bg-surface-800/60 animate-pulse border border-surface-700"
        ></div>
      </div>

      <!-- Empty -->
      <div
        v-else-if="paymentMethods.length === 0"
        class="p-8 bg-yellow-900/20 border border-yellow-500/40 rounded-xl text-center"
      >
        <i class="pi pi-exclamation-triangle text-yellow-400 text-3xl"></i>
        <p class="text-yellow-200 mt-3">{{ t('userDeposit.noMethodsAvailable') }}</p>
      </div>

      <!-- Method Grid -->
      <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <button
          v-for="method in paymentMethods"
          :key="method.id"
          type="button"
          @click="selectMethod(method)"
          class="group relative text-start p-5 rounded-2xl border-2 transition-all duration-200 overflow-hidden"
          :class="
            selectedMethod?.id === method.id
              ? 'border-primary-500 bg-gradient-to-br from-primary-600/20 to-primary-600/10 shadow-lg shadow-primary-500/20'
              : 'border-surface-700 bg-surface-800/60 hover:border-primary-400/60 hover:bg-surface-800'
          "
        >
          <!-- Selected check -->
          <div
            v-if="selectedMethod?.id === method.id"
            class="absolute top-3 end-3 w-7 h-7 rounded-full bg-primary-500 flex items-center justify-center shadow-lg"
          >
            <i class="pi pi-check text-white text-xs font-bold"></i>
          </div>

          <!-- Logo -->
          <div
            class="w-16 h-16 rounded-xl bg-surface-900/70 ring-1 ring-surface-700 flex items-center justify-center overflow-hidden mb-4"
          >
            <img
              v-if="method.icon_url"
              :src="method.icon_url"
              :alt="method.label"
              class="w-full h-full object-cover"
              @error="(e) => (e.target.style.display = 'none')"
            />
            <i v-else class="pi pi-wallet text-2xl text-primary-400"></i>
          </div>

          <h3 class="text-lg font-semibold text-white">{{ method.label }}</h3>
          <p class="text-xs text-surface-400 mt-1 uppercase tracking-wide">{{ method.slug }}</p>
        </button>
      </div>

      <!-- Next Button -->
      <div class="mt-8 flex justify-end">
        <Button
          :label="t('userDeposit.next')"
          icon="pi pi-arrow-right"
          iconPos="right"
          :disabled="!selectedMethod"
          @click="goToNext"
          class="px-8 py-3 font-semibold"
          :class="
            selectedMethod
              ? 'bg-gradient-to-r from-primary-600 to-primary-600 border-0 hover:opacity-90'
              : 'bg-surface-700 border-surface-700 opacity-50'
          "
        />
      </div>
    </section>

    <!-- STEP 2: Selected Method Details + Form -->
    <section v-else id="deposit-details" class="space-y-6">
      <!-- Selected Method Wide Box -->
      <div
        class="relative overflow-hidden rounded-2xl border border-surface-700 bg-gradient-to-br from-surface-800 via-surface-800/80 to-surface-900 p-6 sm:p-8"
      >
        <!-- Decorative gradient blob -->
        <div
          class="absolute -top-20 -end-20 w-64 h-64 rounded-full bg-primary-500/10 blur-3xl pointer-events-none"
        ></div>
        <div
          class="absolute -bottom-20 -start-20 w-64 h-64 rounded-full bg-primary-500/10 blur-3xl pointer-events-none"
        ></div>

        <div class="relative flex flex-col sm:flex-row gap-6 items-start">
          <!-- Logo -->
          <div
            class="w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-2xl bg-surface-900 ring-1 ring-surface-700 overflow-hidden flex items-center justify-center"
          >
            <img
              v-if="selectedMethod.icon_url"
              :src="selectedMethod.icon_url"
              :alt="selectedMethod.label"
              class="w-full h-full object-cover"
            />
            <i v-else class="pi pi-wallet text-3xl text-primary-400"></i>
          </div>

          <!-- Title + meta -->
          <div class="flex-1 min-w-0">
            <div class="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <h2 class="text-2xl font-bold text-white">{{ selectedMethod.label }}</h2>
                <p class="text-xs text-surface-400 mt-1 uppercase tracking-wider">
                  {{ selectedMethod.slug }}
                </p>
              </div>
              <Button
                :label="t('userDeposit.change')"
                icon="pi pi-arrow-left"
                @click="goBack"
                class="p-button-text p-button-sm text-surface-300 hover:text-white"
              />
            </div>

            <!-- Instructions -->
            <div
              v-if="selectedMethod.instructions"
              class="mt-4 p-4 bg-primary-900/20 border border-primary-500/30 rounded-lg"
            >
              <div class="flex items-start gap-3">
                <i class="pi pi-info-circle text-primary-400 mt-0.5"></i>
                <div class="text-sm text-surface-200 whitespace-pre-line">
                  {{ selectedMethod.instructions }}
                </div>
              </div>
            </div>

            <!-- Pay Now button(s) for payment-link methods -->
            <div v-if="payLinks.length" class="mt-5 space-y-2">
              <a
                v-for="link in payLinks"
                :key="link.key"
                :href="link.href"
                target="_blank"
                rel="noopener noreferrer"
                class="flex items-center justify-center gap-2 w-full py-3 rounded-lg font-semibold bg-gradient-to-r from-primary-600 to-primary-600 text-on-primary hover:opacity-90 transition-opacity"
              >
                <i class="pi pi-external-link"></i>
                {{
                  payLinks.length > 1
                    ? `${t('userDeposit.payNow')} — ${link.label}`
                    : t('userDeposit.payNow')
                }}
              </a>
            </div>

            <!-- Fields Display -->
            <div v-if="infoFields.length" class="mt-5 grid grid-cols-1 md:grid-cols-2 gap-3">
              <div
                v-for="field in infoFields"
                :key="field.key"
                class="p-3 bg-surface-900/60 rounded-lg border border-surface-700/70"
              >
                <div class="text-[11px] font-semibold uppercase tracking-wider text-surface-400">
                  {{ field.label }}
                </div>
                <div class="mt-1 flex items-center gap-2">
                  <span
                    class="font-mono text-sm text-white break-all flex-1"
                    :class="!field.value && 'text-surface-500 font-sans italic'"
                  >
                    {{ field.value || field.placeholder || '—' }}
                  </span>
                  <button
                    v-if="field.value"
                    type="button"
                    @click="copyToClipboard(field.value)"
                    class="shrink-0 w-8 h-8 rounded-md bg-surface-800 hover:bg-primary-600 text-surface-300 hover:text-on-primary flex items-center justify-center transition-colors"
                    :title="t('userDeposit.copy')"
                  >
                    <i class="pi pi-copy text-xs"></i>
                  </button>
                </div>
              </div>
            </div>

            <!-- Warning -->
            <div
              class="mt-5 p-3 bg-yellow-900/20 border border-yellow-500/40 rounded-lg flex items-start gap-2"
            >
              <i class="pi pi-exclamation-triangle text-yellow-400 mt-0.5"></i>
              <p class="text-xs text-yellow-200">
                {{ t('userDeposit.warningIncorrectAddress') }}
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- Submit Form -->
      <div class="rounded-2xl border border-surface-700 bg-surface-800/60 p-6 sm:p-8">
        <h3 class="text-lg font-semibold text-white mb-5 flex items-center gap-2">
          <i class="pi pi-pencil text-primary-400"></i>
          {{ t('userDeposit.submitButton') }}
        </h3>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          <!-- Amount -->
          <div class="md:col-span-2">
            <label class="text-sm font-medium mb-2 block text-surface-300">
              {{ t('userDeposit.amountLabel') }} <span class="text-red-400">*</span>
            </label>
            <InputNumber
              v-model="depositForm.amount"
              mode="currency"
              currency="USD"
              :min="0"
              :placeholder="t('userDeposit.amountPlaceholder')"
              class="w-full"
              :pt="{
                input: {
                  class:
                    'bg-surface-900 border-surface-600 text-white w-full text-lg font-semibold',
                },
              }"
            />
          </div>

          <!-- Transaction ID -->
          <div class="md:col-span-2">
            <label class="text-sm font-medium mb-2 block text-surface-300">
              {{ t('userDeposit.transactionId') }}
              <span class="text-surface-500 text-xs">({{ t('userDeposit.optional') }})</span>
            </label>
            <InputText
              v-model="depositForm.txn_id"
              :placeholder="t('userDeposit.txnIdPlaceholder')"
              class="w-full bg-surface-900 border-surface-600 text-white"
              maxlength="255"
            />
          </div>

          <!-- Payment Proof -->
          <div class="md:col-span-2">
            <label class="text-sm font-medium mb-2 block text-surface-300">
              {{ t('userDeposit.paymentProof') }} <span class="text-red-400">*</span>
            </label>
            <p class="text-xs text-surface-500 mb-3">
              {{ t('userDeposit.uploadReceiptHint') }}
            </p>

            <div
              v-if="!depositForm.payment_proof"
              class="border-2 border-dashed border-surface-600 hover:border-primary-500 transition-colors rounded-xl p-6 text-center"
            >
              <FileUpload
                mode="basic"
                accept="image/jpeg,image/jpg,image/png,application/pdf"
                :maxFileSize="5 * 1024 * 1024"
                @select="onFileSelect"
                :chooseLabel="t('userDeposit.chooseFile')"
                :auto="true"
                customUpload
                :pt="{
                  chooseButton: {
                    class:
                      'bg-gradient-to-r from-primary-600 to-primary-600 border-0 text-on-primary px-6 py-2 font-semibold',
                  },
                }"
              />
              <p class="text-xs text-surface-500 mt-3">{{ t('userDeposit.dropFileHint') }}</p>
            </div>

            <div
              v-else
              class="flex items-center justify-between gap-3 p-4 bg-green-900/20 border border-green-500/40 rounded-xl"
            >
              <div class="flex items-center gap-3 min-w-0">
                <div
                  class="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center shrink-0"
                >
                  <i class="pi pi-file-check text-green-400"></i>
                </div>
                <div class="min-w-0">
                  <p class="text-sm font-medium text-white truncate">{{ fileLabel }}</p>
                  <p class="text-xs text-surface-400">
                    {{ Math.round((depositForm.payment_proof.size / 1024) * 10) / 10 }} KB
                  </p>
                </div>
              </div>
              <Button
                icon="pi pi-times"
                @click="removeFile"
                class="p-button-text p-button-rounded p-button-sm text-red-400"
                :title="t('userDeposit.removeFile')"
              />
            </div>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="mt-8 flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
          <Button
            :label="t('userDeposit.back')"
            icon="pi pi-arrow-left"
            @click="goBack"
            class="p-button-outlined text-surface-300 border-surface-600"
          />
          <Button
            :label="t('userDeposit.submitDeposit')"
            icon="pi pi-check-circle"
            iconPos="right"
            :loading="submitting"
            :disabled="!canSubmit || submitting"
            @click="submitDeposit"
            class="px-8 py-3 font-semibold"
            :class="
              canSubmit && !submitting
                ? 'bg-gradient-to-r from-primary-500 to-primary-600 border-0 hover:opacity-90'
                : 'bg-surface-700 border-surface-700 opacity-60'
            "
          />
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
:deep(.p-fileupload-choose) {
  width: auto;
}
:deep(.p-inputnumber-input),
:deep(.p-inputtext) {
  width: 100%;
}
</style>
