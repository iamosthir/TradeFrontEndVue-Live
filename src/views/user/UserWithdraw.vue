<script setup>
import { ref, computed, onMounted } from 'vue'
import Button from 'primevue/button'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Dialog from 'primevue/dialog'
import { useToast } from 'primevue/usetoast'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'

const { t } = useI18n()
const toast = useToast()
const authStore = useAuthStore()

const methodsLoading = ref(false)
const submitting = ref(false)
const savingDetails = ref(false)

const methods = ref([])
const selectedMethod = ref(null)
const step = ref(1)

const withdrawalFee = ref({ fee_type: 'fixed', fee_value: 0 })

const withdrawForm = ref({
  amount: null,
})

// Fill-details modal
const detailsDialog = ref(false)
const detailsTarget = ref(null)
const detailsValues = ref({})
const detailsErrors = ref({})

const isImageUrl = (val) => typeof val === 'string' && /^(https?:|\/)/i.test(val.trim())

const resolveIconClass = (method) => {
  const raw = (method?.icon || '').trim()
  const slug = (method?.slug || '').toLowerCase()
  const name = (method?.name || '').toLowerCase()

  const fallbackByKeyword = () => {
    const text = `${slug} ${name}`
    if (/bank|transfer|wire|swift/.test(text)) return 'pi-building'
    if (/usdt|tether|trc|erc|bep|crypto|coin|wallet/.test(text)) return 'pi-wallet'
    if (/btc|bitcoin/.test(text)) return 'pi-bitcoin'
    if (/paypal/.test(text)) return 'pi-paypal'
    if (/visa|master|card|stripe/.test(text)) return 'pi-credit-card'
    if (/whish|whis/.test(text)) return 'pi-mobile'
    return 'pi-money-bill'
  }

  if (!raw || isImageUrl(raw)) return fallbackByKeyword()

  let cls = raw
  if (cls.startsWith('pi pi-')) cls = cls.slice(3)
  if (!cls.startsWith('pi-')) cls = `pi-${cls}`
  return cls
}

// Only the withdrawable portion can be withdrawn: the full account_bal minus the
// locked (non-withdrawable) bonus/loan funds. The deduction still comes off
// account_bal server-side; this is the amount the user is allowed to request.
const availableBalance = computed(() => {
  const total = parseFloat(authStore.user?.account_bal || 0) || 0
  const locked = parseFloat(authStore.user?.locked_balance || 0) || 0
  return Math.max(0, total - locked)
})

const fetchMethods = async () => {
  methodsLoading.value = true
  try {
    const resp = await window.API.post('/get-withdraw-methods', {})
    const data = resp.data
    if (Array.isArray(data)) {
      methods.value = data.filter((m) => m.status === 'enabled')
    } else {
      methods.value = []
    }
  } catch (e) {
    console.error('Error fetching withdrawal methods:', e)
    toast.add({
      severity: 'error',
      summary: t('userWithdraw.error'),
      detail: t('userWithdraw.failedToLoadMethods'),
      life: 3000,
    })
  } finally {
    methodsLoading.value = false
  }
}

const fetchWithdrawalFee = async () => {
  try {
    const resp = await window.API.get('/withdrawal-fee')
    const data = resp.data
    if (data?.success && data.data) {
      withdrawalFee.value = {
        fee_type: data.data.fee_type || 'fixed',
        fee_value: parseFloat(data.data.fee_value || 0),
      }
    }
  } catch (e) {
    console.error('Error fetching withdrawal fee:', e)
  }
}

onMounted(() => {
  fetchMethods()
  fetchWithdrawalFee()
})

const selectMethod = (method) => {
  selectedMethod.value = method
}

const goToNext = () => {
  if (!selectedMethod.value) {
    toast.add({
      severity: 'warn',
      summary: t('userWithdraw.selectMethodTitle'),
      detail: t('userWithdraw.selectMethodDetail'),
      life: 3000,
    })
    return
  }
  if (!selectedMethod.value.is_filled) {
    openDetailsDialog(selectedMethod.value)
    return
  }
  step.value = 2
  setTimeout(() => {
    document.getElementById('withdraw-details')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, 50)
}

const goBack = () => {
  step.value = 1
  setTimeout(() => {
    document.getElementById('methods-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, 50)
}

const openDetailsDialog = (method) => {
  detailsTarget.value = method
  const seed = {}
  ;(method.fields || []).forEach((f) => {
    seed[f.key] = method.details?.[f.key] ?? ''
  })
  detailsValues.value = seed
  detailsErrors.value = {}
  detailsDialog.value = true
}

const validateDetails = () => {
  const errors = {}
  ;(detailsTarget.value?.fields || []).forEach((f) => {
    if (f.required) {
      const v = detailsValues.value[f.key]
      if (v === null || v === undefined || String(v).trim() === '') {
        errors[f.key] = t('userWithdraw.fieldRequired', { field: f.label })
      }
    }
  })
  detailsErrors.value = errors
  return Object.keys(errors).length === 0
}

const saveDetails = async () => {
  if (!validateDetails()) return
  savingDetails.value = true
  try {
    const resp = await window.API.post('/save-payment-details', {
      payment_method_id: detailsTarget.value.id,
      values: detailsValues.value,
    })
    const data = resp.data
    if (data.success) {
      toast.add({
        severity: 'success',
        summary: t('userWithdraw.saved'),
        detail: data.message || t('userWithdraw.detailsSaved'),
        life: 3000,
      })

      const idx = methods.value.findIndex((m) => m.id === detailsTarget.value.id)
      if (idx !== -1) {
        methods.value[idx] = {
          ...methods.value[idx],
          details: data.data?.values || detailsValues.value,
          is_filled: data.data?.is_filled ?? true,
        }
        if (selectedMethod.value?.id === methods.value[idx].id) {
          selectedMethod.value = methods.value[idx]
        }
      }

      detailsDialog.value = false

      if (selectedMethod.value?.is_filled) {
        step.value = 2
        setTimeout(() => {
          document.getElementById('withdraw-details')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }, 50)
      }
    } else {
      if (data.missing_fields?.length) {
        const errs = {}
        data.missing_fields.forEach((k) => (errs[k] = t('userWithdraw.required')))
        detailsErrors.value = errs
      }
      toast.add({
        severity: 'error',
        summary: t('userWithdraw.error'),
        detail: data.message || t('userWithdraw.failedToSaveDetails'),
        life: 4000,
      })
    }
  } catch (e) {
    const data = e.response?.data
    if (data?.missing_fields?.length) {
      const errs = {}
      data.missing_fields.forEach((k) => (errs[k] = t('userWithdraw.required')))
      detailsErrors.value = errs
    } else if (data?.errors) {
      const errs = {}
      Object.entries(data.errors).forEach(([k, v]) => (errs[k] = Array.isArray(v) ? v[0] : v))
      detailsErrors.value = errs
    }
    toast.add({
      severity: 'error',
      summary: t('userWithdraw.error'),
      detail: data?.message || t('userWithdraw.failedToSaveDetails'),
      life: 4000,
    })
  } finally {
    savingDetails.value = false
  }
}

const calculatedFee = computed(() => {
  if (!withdrawForm.value.amount) return 0
  const f = withdrawalFee.value
  if (f.fee_type === 'percentage') {
    return (withdrawForm.value.amount * (f.fee_value || 0)) / 100
  }
  return parseFloat(f.fee_value || 0)
})

const totalDeduct = computed(() => {
  if (!withdrawForm.value.amount) return 0
  return parseFloat(withdrawForm.value.amount) + calculatedFee.value
})

const canSubmit = computed(
  () =>
    selectedMethod.value &&
    selectedMethod.value.is_filled &&
    withdrawForm.value.amount &&
    withdrawForm.value.amount > 0,
)

const submitWithdraw = async () => {
  if (!canSubmit.value) {
    toast.add({
      severity: 'warn',
      summary: t('userWithdraw.missingInfo'),
      detail: t('userWithdraw.enterAmount'),
      life: 3000,
    })
    return
  }

  if (totalDeduct.value > availableBalance.value) {
    toast.add({
      severity: 'error',
      summary: t('userWithdraw.insufficientBalance'),
      detail: t('userWithdraw.insufficientDetail', {
        need: totalDeduct.value.toFixed(2),
        balance: availableBalance.value.toFixed(2),
      }),
      life: 4000,
    })
    return
  }

  submitting.value = true
  try {
    const resp = await window.API.post('/request-withdraw', {
      amount: withdrawForm.value.amount,
      payment_method_id: selectedMethod.value.id,
    })
    const data = resp.data

    if (data.success) {
      toast.add({
        severity: 'success',
        summary: t('userWithdraw.success'),
        detail: data.message || t('userWithdraw.submitSuccess'),
        life: 5000,
      })
      withdrawForm.value = { amount: null }
      selectedMethod.value = null
      step.value = 1
      fetchMethods()
      // Refresh the cached profile so the displayed available balance
      // immediately reflects the deduction.
      authStore.fetchUserProfile?.()
    } else {
      toast.add({
        severity: 'error',
        summary: t('userWithdraw.error'),
        detail: data.message || t('userWithdraw.failedToSubmit'),
        life: 4000,
      })
    }
  } catch (e) {
    const data = e.response?.data
    if (data?.code === 'PAYMENT_DETAILS_REQUIRED') {
      const idx = methods.value.findIndex((m) => m.id === data.data?.payment_method_id)
      if (idx !== -1) {
        methods.value[idx] = { ...methods.value[idx], is_filled: false }
        selectedMethod.value = methods.value[idx]
        openDetailsDialog(methods.value[idx])
      }
      toast.add({
        severity: 'warn',
        summary: t('userWithdraw.actionRequired'),
        detail: data.message,
        life: 4000,
      })
    } else if (data?.message) {
      toast.add({
        severity: 'error',
        summary: t('userWithdraw.error'),
        detail: data.message,
        life: 4000,
      })
    } else {
      toast.add({
        severity: 'error',
        summary: t('userWithdraw.error'),
        detail: t('userWithdraw.errorSubmitting'),
        life: 4000,
      })
    }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="w-full">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8">
      <div>
        <h1 class="text-3xl font-bold text-white">{{ t('userWithdraw.title') }}</h1>
        <p class="text-sm text-surface-400 mt-1">
          {{ t('userWithdraw.subtitle') }}
        </p>
      </div>

      <!-- Step Indicator -->
      <div class="flex items-center gap-2">
        <div
          class="flex items-center gap-2 px-3 py-2 rounded-lg transition-all"
          :class="step === 1 ? 'bg-primary-600/20 ring-1 ring-primary-500' : 'bg-surface-800/60'"
        >
          <span
            class="w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold"
            :class="step === 1 ? 'bg-primary-500 text-on-primary' : 'bg-surface-600 text-surface-300'"
          >1</span>
          <span class="text-sm" :class="step === 1 ? 'text-white font-medium' : 'text-surface-400'">
            {{ t('userWithdraw.stepMethod') }}
          </span>
        </div>
        <i class="pi pi-angle-right text-surface-500"></i>
        <div
          class="flex items-center gap-2 px-3 py-2 rounded-lg transition-all"
          :class="step === 2 ? 'bg-primary-600/20 ring-1 ring-primary-500' : 'bg-surface-800/60'"
        >
          <span
            class="w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold"
            :class="step === 2 ? 'bg-primary-500 text-on-primary' : 'bg-surface-600 text-surface-300'"
          >2</span>
          <span class="text-sm" :class="step === 2 ? 'text-white font-medium' : 'text-surface-400'">
            {{ t('userWithdraw.stepDetails') }}
          </span>
        </div>
      </div>
    </div>

    <!-- Available Balance -->
    <div
      class="mb-8 p-6 rounded-2xl bg-gradient-to-r from-primary-600/20 via-primary-600/15 to-primary-600/20 border border-primary-500/30 relative overflow-hidden"
    >
      <div class="absolute -end-10 -top-10 w-40 h-40 rounded-full bg-primary-500/10 blur-3xl"></div>
      <div class="flex items-center justify-between relative">
        <div>
          <p class="text-sm text-surface-300 mb-1">{{ t('userWithdraw.availableBalance') }}</p>
          <p class="text-3xl sm:text-4xl font-bold text-white">${{ availableBalance.toFixed(2) }}</p>
        </div>
        <i class="pi pi-wallet text-5xl text-primary-300/40"></i>
      </div>
    </div>

    <!-- STEP 1: Methods -->
    <section v-if="step === 1" id="methods-section">
      <div class="mb-4 flex items-center justify-between">
        <h2 class="text-xl font-semibold text-white">{{ t('userWithdraw.selectMethod') }}</h2>
        <span v-if="methods.length" class="text-xs text-surface-400">
          {{ t('userWithdraw.methodsAvailable', { count: methods.length }) }}
        </span>
      </div>

      <div v-if="methodsLoading" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <div
          v-for="n in 3"
          :key="n"
          class="h-40 rounded-2xl bg-surface-800/60 animate-pulse border border-surface-700"
        ></div>
      </div>

      <div
        v-else-if="methods.length === 0"
        class="p-8 bg-yellow-900/20 border border-yellow-500/40 rounded-xl text-center"
      >
        <i class="pi pi-exclamation-triangle text-yellow-400 text-3xl"></i>
        <p class="text-yellow-200 mt-3">{{ t('userWithdraw.noMethods') }}</p>
      </div>

      <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <button
          v-for="method in methods"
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
          <div
            v-if="selectedMethod?.id === method.id"
            class="absolute top-3 end-3 w-7 h-7 rounded-full bg-primary-500 flex items-center justify-center shadow-lg"
          >
            <i class="pi pi-check text-white text-xs font-bold"></i>
          </div>

          <div
            class="w-16 h-16 rounded-xl bg-surface-900/70 ring-1 ring-surface-700 flex items-center justify-center overflow-hidden mb-4"
          >
            <img
              v-if="isImageUrl(method.icon)"
              :src="method.icon"
              :alt="method.name"
              class="w-full h-full object-cover"
              @error="(e) => (e.target.style.display = 'none')"
            />
            <i v-else :class="['pi', resolveIconClass(method), 'text-2xl text-primary-400']"></i>
          </div>

          <h3 class="text-lg font-semibold text-white">{{ method.name }}</h3>
          <p class="text-xs text-surface-400 mt-1 uppercase tracking-wide">{{ method.slug }}</p>

          <div class="mt-3 flex items-center gap-2">
            <span
              v-if="method.is_filled"
              class="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-md bg-green-500/15 text-green-300 border border-green-500/30"
            >
              <i class="pi pi-check-circle text-[10px]"></i> {{ t('userWithdraw.ready') }}
            </span>
            <span
              v-else
              class="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30"
            >
              <i class="pi pi-exclamation-circle text-[10px]"></i> {{ t('userWithdraw.completeDetails') }}
            </span>
            <span
              class="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-md bg-surface-900/60 text-surface-300 border border-surface-700"
            >
              {{ t('userWithdraw.fee') }}
              {{
                withdrawalFee.fee_type === 'percentage'
                  ? `${withdrawalFee.fee_value}%`
                  : `$${parseFloat(withdrawalFee.fee_value || 0).toFixed(2)}`
              }}
            </span>
          </div>

          <div
            v-if="!method.is_filled"
            class="mt-4 pt-3 border-t border-surface-700/60 flex items-center justify-between"
          >
            <span class="text-xs text-surface-400">{{ t('userWithdraw.setupRequired') }}</span>
            <span
              class="text-xs text-primary-300 font-medium inline-flex items-center gap-1"
              @click.stop="openDetailsDialog(method)"
            >
              {{ t('userWithdraw.fillNow') }} <i class="pi pi-arrow-right text-[10px]"></i>
            </span>
          </div>
        </button>
      </div>

      <div class="mt-8 flex justify-end">
        <Button
          :label="t('userWithdraw.next')"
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

    <!-- STEP 2: Details + form -->
    <section v-else id="withdraw-details" class="space-y-6">
      <div
        class="relative overflow-hidden rounded-2xl border border-surface-700 bg-gradient-to-br from-surface-800 via-surface-800/80 to-surface-900 p-6 sm:p-8"
      >
        <div
          class="absolute -top-20 -end-20 w-64 h-64 rounded-full bg-primary-500/10 blur-3xl pointer-events-none"
        ></div>
        <div
          class="absolute -bottom-20 -start-20 w-64 h-64 rounded-full bg-primary-500/10 blur-3xl pointer-events-none"
        ></div>

        <div class="relative flex flex-col sm:flex-row gap-6 items-start">
          <div
            class="w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-2xl bg-surface-900 ring-1 ring-surface-700 overflow-hidden flex items-center justify-center"
          >
            <img
              v-if="isImageUrl(selectedMethod.icon)"
              :src="selectedMethod.icon"
              :alt="selectedMethod.name"
              class="w-full h-full object-cover"
            />
            <i v-else :class="['pi', resolveIconClass(selectedMethod), 'text-3xl text-primary-400']"></i>
          </div>

          <div class="flex-1 min-w-0">
            <div class="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <h2 class="text-2xl font-bold text-white">{{ selectedMethod.name }}</h2>
                <p class="text-xs text-surface-400 mt-1 uppercase tracking-wider">
                  {{ selectedMethod.slug }}
                </p>
              </div>
              <div class="flex items-center gap-2">
                <Button
                  :label="t('userWithdraw.editDetails')"
                  icon="pi pi-pencil"
                  @click="openDetailsDialog(selectedMethod)"
                  class="p-button-text p-button-sm text-surface-300 hover:text-white"
                />
                <Button
                  :label="t('userWithdraw.change')"
                  icon="pi pi-arrow-left"
                  @click="goBack"
                  class="p-button-text p-button-sm text-surface-300 hover:text-white"
                />
              </div>
            </div>

            <div
              class="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm"
            >
              <div class="p-3 bg-surface-900/60 rounded-lg border border-surface-700/70">
                <div class="text-[11px] uppercase tracking-wider text-surface-400">{{ t('userWithdraw.feeType') }}</div>
                <div class="mt-1 text-white font-semibold capitalize">{{ withdrawalFee.fee_type }}</div>
              </div>
              <div class="p-3 bg-surface-900/60 rounded-lg border border-surface-700/70">
                <div class="text-[11px] uppercase tracking-wider text-surface-400">{{ t('userWithdraw.feeValue') }}</div>
                <div class="mt-1 text-white font-semibold">
                  {{
                    withdrawalFee.fee_type === 'percentage'
                      ? `${withdrawalFee.fee_value}%`
                      : `$${parseFloat(withdrawalFee.fee_value || 0).toFixed(2)}`
                  }}
                </div>
              </div>
              <div class="p-3 bg-surface-900/60 rounded-lg border border-surface-700/70">
                <div class="text-[11px] uppercase tracking-wider text-surface-400">{{ t('userWithdraw.status') }}</div>
                <div class="mt-1 font-semibold" :class="selectedMethod.is_filled ? 'text-green-400' : 'text-amber-400'">
                  {{ selectedMethod.is_filled ? t('userWithdraw.ready') : t('userWithdraw.detailsNeeded') }}
                </div>
              </div>
            </div>

            <!-- Saved details -->
            <div
              v-if="selectedMethod.fields?.length"
              class="mt-5 grid grid-cols-1 md:grid-cols-2 gap-3"
            >
              <div
                v-for="field in selectedMethod.fields"
                :key="field.key"
                class="p-3 bg-surface-900/60 rounded-lg border border-surface-700/70"
              >
                <div class="text-[11px] font-semibold uppercase tracking-wider text-surface-400">
                  {{ field.label }}
                  <span v-if="field.required" class="text-red-400">*</span>
                </div>
                <div class="mt-1 font-mono text-sm break-all"
                  :class="selectedMethod.details?.[field.key] ? 'text-white' : 'text-surface-500 italic font-sans'"
                >
                  {{ selectedMethod.details?.[field.key] || t('userWithdraw.notProvided') }}
                </div>
              </div>
            </div>

            <div
              class="mt-5 p-3 bg-yellow-900/20 border border-yellow-500/40 rounded-lg flex items-start gap-2"
            >
              <i class="pi pi-info-circle text-yellow-400 mt-0.5"></i>
              <p class="text-xs text-yellow-200">
                {{ t('userWithdraw.warning') }}
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- Withdraw Form -->
      <div class="rounded-2xl border border-surface-700 bg-surface-800/60 p-6 sm:p-8">
        <h3 class="text-lg font-semibold text-white mb-5 flex items-center gap-2">
          <i class="pi pi-send text-primary-400"></i>
          {{ t('userWithdraw.requestHeading') }}
        </h3>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div class="md:col-span-2">
            <label class="text-sm font-medium mb-2 block text-surface-300">
              {{ t('userWithdraw.amountLabel') }} <span class="text-red-400">*</span>
            </label>
            <InputNumber
              v-model="withdrawForm.amount"
              mode="currency"
              currency="USD"
              :min="0"
              :placeholder="t('userWithdraw.amountPlaceholder')"
              class="w-full"
              :pt="{
                input: { class: 'bg-surface-900 border-surface-600 text-white w-full text-lg font-semibold' },
              }"
            />
            <p class="text-xs text-surface-400 mt-2">
              {{ t('userWithdraw.availableLabel') }} <span class="text-white font-medium">${{ availableBalance.toFixed(2) }}</span>
            </p>
          </div>

        </div>

        <!-- Fee Preview -->
        <div
          v-if="withdrawForm.amount"
          class="mt-6 p-4 rounded-xl bg-gradient-to-r from-primary-900/20 to-primary-900/20 border border-primary-500/30"
        >
          <p class="font-semibold text-primary-200 mb-3">{{ t('userWithdraw.transactionSummary') }}</p>
          <div class="space-y-2 text-sm">
            <div class="flex justify-between">
              <span class="text-surface-300">{{ t('userWithdraw.withdrawalAmount') }}</span>
              <span class="font-semibold text-white">${{ parseFloat(withdrawForm.amount).toFixed(2) }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-surface-300">
                {{ t('userWithdraw.feeLabel') }}
                <span class="text-xs text-surface-500">
                  ({{
                    withdrawalFee.fee_type === 'percentage'
                      ? `${withdrawalFee.fee_value}%`
                      : t('userWithdraw.fixed')
                  }})
                </span>
              </span>
              <span class="font-semibold text-red-400">+ ${{ calculatedFee.toFixed(2) }}</span>
            </div>
            <div class="flex justify-between pt-2 border-t border-surface-700">
              <span class="text-surface-200 font-medium">{{ t('userWithdraw.totalDeducted') }}</span>
              <span class="font-bold text-orange-400 text-lg">${{ totalDeduct.toFixed(2) }}</span>
            </div>
            <div
              v-if="totalDeduct > availableBalance"
              class="mt-2 p-2 rounded bg-red-900/30 border border-red-500/40 text-xs text-red-200 flex items-center gap-2"
            >
              <i class="pi pi-times-circle"></i>
              {{ t('userWithdraw.exceedsBalance') }}
            </div>
          </div>
        </div>

        <div class="mt-8 flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
          <Button
            :label="t('userWithdraw.back')"
            icon="pi pi-arrow-left"
            @click="goBack"
            class="p-button-outlined text-surface-300 border-surface-600"
          />
          <Button
            :label="t('userWithdraw.submit')"
            icon="pi pi-check-circle"
            iconPos="right"
            :loading="submitting"
            :disabled="!canSubmit || submitting || totalDeduct > availableBalance"
            @click="submitWithdraw"
            class="px-8 py-3 font-semibold"
            :class="
              canSubmit && !submitting && totalDeduct <= availableBalance
                ? 'bg-gradient-to-r from-primary-500 to-primary-600 border-0 hover:opacity-90'
                : 'bg-surface-700 border-surface-700 opacity-60'
            "
          />
        </div>
      </div>
    </section>

    <!-- Fill / Edit Details Dialog -->
    <Dialog
      v-model:visible="detailsDialog"
      modal
      :draggable="false"
      :closable="!savingDetails"
      :header="
        detailsTarget
          ? t('userWithdraw.paymentDetailsHeader', { name: detailsTarget.name })
          : t('userWithdraw.paymentDetails')
      "
      :style="{ width: '32rem' }"
      :pt="{
        root: { class: 'bg-surface-900' },
        header: { class: 'bg-surface-900 text-white border-b border-surface-700' },
        content: { class: 'bg-surface-900 text-white' },
      }"
    >
      <div v-if="detailsTarget" class="space-y-4">
        <p class="text-sm text-surface-400">
          {{ t('userWithdraw.dialogHint') }}
        </p>

        <div v-for="field in detailsTarget.fields || []" :key="field.key">
          <label class="text-sm font-medium mb-1.5 block text-surface-300">
            {{ field.label }}
            <span v-if="field.required" class="text-red-400">*</span>
          </label>
          <InputText
            v-model="detailsValues[field.key]"
            :placeholder="field.label"
            class="w-full bg-surface-800 border-surface-600 text-white"
          />
          <p v-if="detailsErrors[field.key]" class="text-xs text-red-400 mt-1">
            {{ detailsErrors[field.key] }}
          </p>
        </div>
      </div>

      <template #footer>
        <div class="flex justify-end gap-2">
          <Button
            :label="t('userWithdraw.cancel')"
            @click="detailsDialog = false"
            class="p-button-text text-surface-300"
            :disabled="savingDetails"
          />
          <Button
            :label="t('userWithdraw.saveDetails')"
            icon="pi pi-check"
            :loading="savingDetails"
            @click="saveDetails"
            class="bg-gradient-to-r from-primary-600 to-primary-600 border-0 font-semibold"
          />
        </div>
      </template>
    </Dialog>
  </div>
</template>

<style scoped>
:deep(.p-inputnumber-input),
:deep(.p-inputtext) {
  width: 100%;
}
</style>
