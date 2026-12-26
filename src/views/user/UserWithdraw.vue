<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import InputNumber from 'primevue/inputnumber'
import { useToast } from 'primevue/usetoast'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import DsSheet from '@/components/v2/DsSheet.vue'
import { useIsDesktop } from '@/composables/useBreakpoint'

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
    document
      .getElementById('withdraw-details')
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
          document
            .getElementById('withdraw-details')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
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

// ---------------------------------------------------------------------------
// Design v2 — presentation only. Methods, saving details, the fee and sending
// the request are the functions above.
// ---------------------------------------------------------------------------
const isDesktop = useIsDesktop()

// Steps slide in the direction of travel
const stepTransition = ref('ds-slide-next')
watch(step, (next, prev) => {
  stepTransition.value = next >= prev ? 'ds-slide-next' : 'ds-slide-prev'
})

// Method logos that fail to load fall back to the method's icon
const failedIcons = ref({})
const showIconImage = (method) => isImageUrl(method?.icon) && !failedIcons.value[method?.id]
const markIconFailed = (method) => {
  failedIcons.value = { ...failedIcons.value, [method.id]: true }
}

// Money as the page always rounded it (toFixed), with thousands separators
const usd = (value) => {
  const [whole, cents] = (parseFloat(value) || 0).toFixed(2).split('.')
  return `$${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${cents}`
}

// The fee as the page always wrote it: "1.5%" or "$2.00"
const feeText = computed(() =>
  withdrawalFee.value.fee_type === 'percentage'
    ? `${withdrawalFee.value.fee_value}%`
    : `$${parseFloat(withdrawalFee.value.fee_value || 0).toFixed(2)}`,
)

const exceedsBalance = computed(() => totalDeduct.value > availableBalance.value)

// Max: the largest amount whose total (amount + fee) still fits the available
// balance. It fills the amount field, like typing it.
const maxAmount = computed(() => {
  const balance = availableBalance.value
  const isPercent = withdrawalFee.value.fee_type === 'percentage'
  const rate = parseFloat(withdrawalFee.value.fee_value || 0) || 0
  const total = (amount) => amount + (isPercent ? (amount * rate) / 100 : rate)
  const raw = isPercent ? balance / (1 + rate / 100) : balance - rate
  let amount = Math.floor(raw * 100 + 1e-6) / 100
  if (total(amount) > balance) amount = Math.round((amount - 0.01) * 100) / 100
  return amount > 0 ? amount : 0
})
const fillMax = () => {
  withdrawForm.value.amount = maxAmount.value
}

// The sheet stays open while the details are saving (the old dialog hid its
// close button then)
const onDetailsSheet = (open) => {
  if (open || !savingDetails.value) detailsDialog.value = open
}
</script>

<template>
  <div class="wd" :class="{ 'is-desk': isDesktop }">
    <header class="wd-head">
      <div class="wd-head-text">
        <h1 v-if="isDesktop" class="ds-h1">{{ t('userWithdraw.title') }}</h1>
        <p class="wd-sub">{{ t('userWithdraw.subtitle') }}</p>
      </div>
      <ol class="wd-steps">
        <li class="wd-step is-on" :aria-current="step === 1 ? 'step' : undefined">
          <b>1</b><span>{{ t('userWithdraw.stepMethod') }}</span>
        </li>
        <li
          class="wd-step"
          :class="{ 'is-on': step === 2 }"
          :aria-current="step === 2 ? 'step' : undefined"
        >
          <b>2</b><span>{{ t('userWithdraw.stepDetails') }}</span>
        </li>
      </ol>
    </header>
    <div class="ds-progress wd-progress">
      <span :style="{ '--v': step / 2 }"></span>
    </div>

    <!-- Available balance -->
    <div class="ds-card wd-avail">
      <span class="wd-avail-label"
        ><i class="ph ph-wallet"></i>{{ t('userWithdraw.availableBalance') }}</span
      >
      <b class="ds-ltr">{{ usd(availableBalance) }}</b>
    </div>

    <div class="ds-swap-area">
      <Transition :name="stepTransition">
        <!-- STEP 1: withdrawal method -->
        <section v-if="step === 1" id="methods-section" key="s1" class="wd-pane">
          <div class="wd-pane-head">
            <h2 class="ds-section-title">{{ t('userWithdraw.selectMethod') }}</h2>
            <span v-if="methods.length" class="wd-count">{{
              t('userWithdraw.methodsAvailable', { count: methods.length })
            }}</span>
          </div>

          <div v-if="methodsLoading" class="wd-methods" aria-hidden="true">
            <div v-for="n in 3" :key="n" class="ds-card wd-method">
              <span class="wd-method-row">
                <span class="ds-skel" style="width: 44px; height: 44px; border-radius: 12px"></span>
                <span class="wd-method-main">
                  <span class="ds-skel" style="width: 120px; height: 14px"></span>
                  <span class="ds-skel" style="width: 90px; height: 10px; margin-top: 6px"></span>
                </span>
              </span>
            </div>
          </div>

          <div v-else-if="methods.length === 0" class="ds-banner" role="status">
            <i class="ph ph-warning"></i>
            <div class="ds-banner-text">{{ t('userWithdraw.noMethods') }}</div>
          </div>

          <div
            v-else
            class="wd-methods"
            role="radiogroup"
            :aria-label="t('userWithdraw.selectMethod')"
          >
            <div
              v-for="(method, i) in methods"
              :key="method.id"
              class="ds-card wd-method ds-rise"
              :class="{ 'is-on': selectedMethod?.id === method.id }"
              :style="{ '--i': i }"
            >
              <button
                type="button"
                role="radio"
                class="wd-method-row wd-method-pick ds-press"
                :aria-checked="selectedMethod?.id === method.id"
                @click="selectMethod(method)"
              >
                <span class="wd-method-icon">
                  <img
                    v-if="showIconImage(method)"
                    :src="method.icon"
                    :alt="method.name"
                    @error="markIconFailed(method)"
                  />
                  <i v-else :class="['pi', resolveIconClass(method)]"></i>
                </span>
                <span class="wd-method-main">
                  <span class="wd-method-title"
                    ><bdi>{{ method.name }}</bdi></span
                  >
                  <span class="wd-method-sub"
                    ><span class="ds-ltr">{{ method.slug }}</span> · {{ t('userWithdraw.fee') }}
                    <span class="ds-ltr">{{ feeText }}</span></span
                  >
                </span>
                <span
                  class="ds-pill ds-pill-sm wd-method-pill"
                  :class="method.is_filled ? 'ds-pill-up' : 'ds-pill-warn'"
                  >{{
                    method.is_filled ? t('userWithdraw.ready') : t('userWithdraw.setupRequired')
                  }}</span
                >
              </button>
              <div v-if="!method.is_filled" class="wd-method-setup">
                <span>{{ t('userWithdraw.completeDetails') }}</span>
                <button type="button" class="ds-link-btn" @click="openDetailsDialog(method)">
                  {{ t('userWithdraw.fillNow') }}<i class="ph ph-arrow-right ds-flip-rtl"></i>
                </button>
              </div>
            </div>
          </div>

          <div class="wd-actions">
            <button
              type="button"
              class="ds-btn ds-btn-primary ds-btn-lg"
              :disabled="!selectedMethod"
              @click="goToNext"
            >
              <span class="ds-btn-label">{{ t('userWithdraw.next') }}</span>
              <i class="ph ph-arrow-right ds-flip-rtl"></i>
            </button>
          </div>
        </section>

        <!-- STEP 2: details and request -->
        <section v-else id="withdraw-details" key="s2" class="wd-pane">
          <!-- The chosen method -->
          <div class="ds-card wd-method is-head">
            <div class="wd-method-row">
              <span class="wd-method-icon">
                <img
                  v-if="showIconImage(selectedMethod)"
                  :src="selectedMethod.icon"
                  :alt="selectedMethod.name"
                  @error="markIconFailed(selectedMethod)"
                />
                <i v-else :class="['pi', resolveIconClass(selectedMethod)]"></i>
              </span>
              <span class="wd-method-main">
                <span class="wd-method-title"
                  ><bdi>{{ selectedMethod.name }}</bdi></span
                >
                <span class="wd-method-sub ds-ltr">{{ selectedMethod.slug }}</span>
              </span>
              <button type="button" class="ds-btn ds-btn-ghost ds-btn-sm" @click="goBack">
                <i class="ph ph-arrow-left ds-flip-rtl"></i>
                <span class="ds-btn-label">{{ t('userWithdraw.change') }}</span>
              </button>
            </div>
          </div>

          <!-- Where the money goes -->
          <div class="ds-card wd-details">
            <div class="wd-details-head">
              <span class="wd-details-title">{{ t('userWithdraw.paymentDetails') }}</span>
              <span
                class="ds-pill ds-pill-sm"
                :class="selectedMethod.is_filled ? 'ds-pill-up' : 'ds-pill-warn'"
                >{{
                  selectedMethod.is_filled
                    ? t('userWithdraw.ready')
                    : t('userWithdraw.detailsNeeded')
                }}</span
              >
              <button
                type="button"
                class="ds-link-btn wd-edit"
                @click="openDetailsDialog(selectedMethod)"
              >
                <i class="ph ph-pencil-simple"></i>{{ t('userWithdraw.editDetails') }}
              </button>
            </div>
            <div v-for="field in selectedMethod.fields || []" :key="field.key" class="wd-field">
              <span class="wd-field-label"
                >{{ field.label }} <span v-if="field.required" class="wd-req">*</span></span
              >
              <span v-if="selectedMethod.details?.[field.key]" class="wd-field-value"
                ><bdi>{{ selectedMethod.details[field.key] }}</bdi></span
              >
              <span v-else class="wd-field-value is-empty">{{
                t('userWithdraw.notProvided')
              }}</span>
            </div>
          </div>

          <div class="ds-banner">
            <i class="ph ph-warning"></i>
            <div class="ds-banner-text">{{ t('userWithdraw.warning') }}</div>
          </div>

          <!-- The request -->
          <section class="wd-form">
            <h3 class="wd-form-title">
              <i class="ph ph-paper-plane-tilt"></i>{{ t('userWithdraw.requestHeading') }}
            </h3>

            <div class="ds-field">
              <label for="wd-amount" class="ds-field-label"
                >{{ t('userWithdraw.amountLabel') }} <span class="wd-req">*</span></label
              >
              <div class="ds-input-wrap" :class="{ 'is-invalid': exceedsBalance }">
                <InputNumber
                  v-model="withdrawForm.amount"
                  input-id="wd-amount"
                  mode="currency"
                  currency="USD"
                  :min="0"
                  :placeholder="t('userWithdraw.amountPlaceholder')"
                  :pt="{ root: { class: 'ds-num-field' } }"
                />
                <button
                  type="button"
                  class="ds-chip wd-max"
                  :class="{ 'is-active': maxAmount > 0 && withdrawForm.amount === maxAmount }"
                  :disabled="maxAmount <= 0"
                  @click="fillMax"
                >
                  {{ t('userWithdraw.max') }}
                </button>
              </div>
              <p v-if="exceedsBalance" class="ds-field-error" role="alert">
                <i class="ph ph-warning-circle"></i>{{ t('userWithdraw.exceedsBalance') }}
              </p>
              <p v-else class="ds-field-help">
                {{ t('userWithdraw.availableLabel') }}
                <span class="ds-ltr">{{ usd(availableBalance) }}</span>
              </p>
            </div>

            <div class="wd-summary">
              <span class="ds-field-label">{{ t('userWithdraw.transactionSummary') }}</span>
              <div class="wd-summary-box">
                <div class="ds-kv">
                  <span class="ds-k">{{ t('userWithdraw.withdrawalAmount') }}</span>
                  <span class="ds-v"
                    ><span class="ds-ltr">{{ usd(withdrawForm.amount) }}</span></span
                  >
                </div>
                <div class="ds-kv">
                  <span class="ds-k"
                    >{{ t('userWithdraw.feeLabel') }}
                    <span class="ds-t-3 ds-ltr"
                      >({{
                        withdrawalFee.fee_type === 'percentage'
                          ? `${withdrawalFee.fee_value}%`
                          : t('userWithdraw.fixed')
                      }})</span
                    ></span
                  >
                  <span class="ds-v"
                    ><span class="ds-ltr">+ {{ usd(calculatedFee) }}</span></span
                  >
                </div>
                <div class="ds-kv is-total">
                  <span class="ds-k">{{ t('userWithdraw.totalDeducted') }}</span>
                  <span class="ds-v"
                    ><span class="ds-ltr">{{ usd(totalDeduct) }}</span></span
                  >
                </div>
              </div>
            </div>
          </section>

          <div class="wd-actions is-split">
            <button type="button" class="ds-btn ds-btn-secondary ds-btn-lg" @click="goBack">
              <i class="ph ph-arrow-left ds-flip-rtl"></i>
              <span class="ds-btn-label">{{ t('userWithdraw.back') }}</span>
            </button>
            <button
              type="button"
              class="ds-btn ds-btn-primary ds-btn-lg"
              :class="{ 'is-loading': submitting }"
              :disabled="!canSubmit || submitting || exceedsBalance"
              @click="submitWithdraw"
            >
              <span class="ds-btn-label">{{ t('userWithdraw.submit') }}</span>
              <i v-if="isDesktop" class="ph ph-check-circle"></i>
            </button>
          </div>
        </section>
      </Transition>
    </div>

    <!-- Fill / edit payment details -->
    <DsSheet
      :open="detailsDialog"
      :title="
        detailsTarget
          ? t('userWithdraw.paymentDetailsHeader', { name: detailsTarget.name })
          : t('userWithdraw.paymentDetails')
      "
      @update:open="onDetailsSheet"
    >
      <form
        v-if="detailsTarget"
        id="wd-details-form"
        class="ds-stack-16"
        novalidate
        @submit.prevent="saveDetails"
      >
        <p class="ds-t-2 wd-hint">{{ t('userWithdraw.dialogHint') }}</p>
        <div v-for="(field, i) in detailsTarget.fields || []" :key="field.key" class="ds-field">
          <label :for="`wd-field-${i}`" class="ds-field-label"
            >{{ field.label }} <span v-if="field.required" class="wd-req">*</span></label
          >
          <div class="ds-input-wrap" :class="{ 'is-invalid': detailsErrors[field.key] }">
            <input
              :id="`wd-field-${i}`"
              v-model="detailsValues[field.key]"
              class="ds-input"
              autocomplete="off"
              :dir="detailsValues[field.key] ? 'auto' : undefined"
              :placeholder="field.label"
              :aria-invalid="!!detailsErrors[field.key]"
            />
          </div>
          <p v-if="detailsErrors[field.key]" class="ds-field-error">
            <i class="ph ph-warning-circle"></i>{{ detailsErrors[field.key] }}
          </p>
        </div>
      </form>
      <template #foot>
        <div class="wd-sheet-actions">
          <button
            type="button"
            class="ds-btn ds-btn-secondary ds-btn-lg"
            :disabled="savingDetails"
            @click="detailsDialog = false"
          >
            <span class="ds-btn-label">{{ t('userWithdraw.cancel') }}</span>
          </button>
          <button
            type="submit"
            form="wd-details-form"
            class="ds-btn ds-btn-primary ds-btn-lg"
            :class="{ 'is-loading': savingDetails }"
            :disabled="savingDetails"
          >
            <i class="ph ph-check"></i>
            <span class="ds-btn-label">{{ t('userWithdraw.saveDetails') }}</span>
          </button>
        </div>
      </template>
    </DsSheet>
  </div>
</template>

<style scoped>
/* ======================== App layout ======================== */
.wd {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 8px var(--gutter) 0;
}
.wd-head {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.wd-sub {
  font-size: 13px;
  color: var(--text-2);
}
.wd-steps {
  display: flex;
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.wd-step {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 550;
  color: var(--text-3);
  transition: color var(--d-base) ease;
}
.wd-step b {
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
.wd-step.is-on {
  color: var(--text);
}
.wd-step.is-on b {
  background: var(--accent);
  color: var(--on-accent);
}
[dir='rtl'] .wd-progress > span {
  transform-origin: 100% 50%;
}

/* Available balance (mockup: avail card) */
.wd-avail {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
}
.wd-avail-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-3);
}
.wd-avail-label i {
  font-size: 18px;
  color: var(--accent-text);
}
.wd-avail b {
  font-size: 18px;
  font-weight: 650;
  letter-spacing: -0.01em;
}

.wd-pane {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-top: 6px;
  /* the page scrolls a step into view; keep it clear of the fixed top bar */
  scroll-margin-top: calc(var(--ds-shell-top) + 12px);
}
.wd-pane-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}
.wd-pane-head .ds-section-title {
  margin: 0;
}
.wd-count {
  flex: none;
  font-size: 12.5px;
  color: var(--text-3);
}

/* Methods (mockup: method rows) */
.wd-methods {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
  align-items: start;
}
.wd-method {
  overflow: hidden;
  padding: 0;
  border: 1.5px solid var(--line);
  box-shadow: none;
  transition:
    border-color var(--d-fast) ease,
    background-color var(--d-fast) ease;
}
.ds-card.wd-method.is-on {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 6%, var(--bg-raised));
}
.wd-method.is-head {
  background: var(--bg-raised);
}
.wd-method-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 12px 14px;
  text-align: start;
  color: inherit;
}
.wd-method-icon {
  flex: none;
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  overflow: hidden;
  border-radius: 12px;
  background: var(--fill);
  color: var(--accent-text);
}
.wd-method-icon i {
  font-size: 20px;
}
.wd-method-icon img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.wd-method-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.wd-method-title {
  font-size: 15px;
  font-weight: 600;
}
.wd-method-sub {
  font-size: 12px;
  color: var(--text-3);
  text-align: start;
}
.wd-method-pill {
  flex: none;
}
.wd-method-setup {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin: 0 14px;
  padding: 9px 0 11px;
  border-top: 1px solid var(--line);
  font-size: 12.5px;
  color: var(--text-3);
}
.wd-method-setup .ds-link-btn {
  margin: 0;
  font-size: 13px;
}

/* Saved details */
.wd-details {
  padding: 4px 16px;
  box-shadow: none;
}
.wd-details-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 0;
}
.wd-details-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-2);
}
.wd-edit {
  margin: 0;
  margin-inline-start: auto;
  font-size: 13px;
}
.wd-field {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 11px 0;
  border-top: 1px solid var(--line);
}
.wd-field-label {
  font-size: 12px;
  color: var(--text-3);
}
.wd-field-value {
  font-family: var(--font-mono, ui-monospace, monospace);
  font-size: 14px;
  font-weight: 550;
  overflow-wrap: anywhere;
}
.wd-field-value.is-empty {
  font-family: inherit;
  font-style: italic;
  font-weight: 400;
  color: var(--text-3);
}
.wd-req {
  color: var(--down);
}

/* Request */
.wd-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.wd-form-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 620;
}
.wd-form-title i {
  color: var(--accent-text);
}
.ds-chip.wd-max {
  height: 28px;
  padding: 0 11px;
  font-size: 12.5px;
  background: var(--fill-strong);
}
.ds-chip.wd-max.is-active {
  background: var(--text);
  color: var(--bg);
}
.ds-chip.wd-max:disabled {
  opacity: 0.45;
}
.wd-summary {
  display: flex;
  flex-direction: column;
}
.wd-summary-box {
  padding: 2px 16px;
  border-radius: var(--r-card);
  background: var(--bg-raised);
  border: 1px solid var(--line);
}
.wd-summary .ds-kv {
  font-size: 14px;
}
.wd-summary .ds-kv.is-total .ds-k,
.wd-summary .ds-kv.is-total .ds-v {
  font-weight: 650;
  color: var(--text);
}
.wd-actions {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
  padding-top: 4px;
}
.wd-actions.is-split {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

/* Details sheet */
.wd-hint {
  font-size: 13.5px;
}
.wd-sheet-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

/* ======================== Website layout ======================== */
.wd.is-desk {
  padding: 0;
}
.wd.is-desk .wd-head {
  flex-direction: row;
  align-items: flex-end;
  justify-content: space-between;
}
.wd.is-desk .wd-sub {
  margin-top: 4px;
  font-size: 14px;
}
.wd.is-desk .wd-avail {
  padding: 18px 22px;
}
.wd.is-desk .wd-avail b {
  font-size: 24px;
}
.wd.is-desk .wd-form {
  padding: 22px 24px;
  border-radius: var(--r-card);
  background: var(--bg-raised);
  border: 1px solid var(--line);
  box-shadow: var(--shadow-card);
}
html:not(.dark) .wd.is-desk .wd-form {
  border-color: rgb(16 20 28 / 0.05);
}
.wd.is-desk .wd-summary-box {
  background: var(--fill);
  border-color: transparent;
}
.wd.is-desk .wd-actions {
  display: flex;
  justify-content: flex-end;
}
.wd.is-desk .wd-actions.is-split {
  justify-content: space-between;
}
</style>
