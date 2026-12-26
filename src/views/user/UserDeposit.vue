<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import InputNumber from 'primevue/inputnumber'
import FileUpload from 'primevue/fileupload'
import { useToast } from 'primevue/usetoast'
import { useI18n } from 'vue-i18n'
import { useIsDesktop } from '@/composables/useBreakpoint'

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

// ---------------------------------------------------------------------------
// Design v2 — presentation only. Methods, the form, copying and sending are
// the functions above.
// ---------------------------------------------------------------------------
const isDesktop = useIsDesktop()

// Steps slide in the direction of travel
const stepTransition = ref('ds-slide-next')
watch(step, (next, prev) => {
  stepTransition.value = next >= prev ? 'ds-slide-next' : 'ds-slide-prev'
})

// Method logos that fail to load fall back to the wallet icon
const failedIcons = ref({})
const iconFailed = (method) => !!failedIcons.value[method?.id]
const markIconFailed = (method) => {
  failedIcons.value = { ...failedIcons.value, [method.id]: true }
}

// Quick amounts (they fill the amount field, like typing it)
const QUICK_AMOUNTS = [250, 500, 1000, 2500]
const fileSize = (file) => `${Math.round((file.size / 1024) * 10) / 10} KB`
</script>

<template>
  <div class="dp" :class="{ 'is-desk': isDesktop }">
    <header class="dp-head">
      <div class="dp-head-text">
        <h1 v-if="isDesktop" class="ds-h1">{{ t('userDeposit.title') || 'Deposit Funds' }}</h1>
        <p class="dp-sub">{{ t('userDeposit.subtitle') }}</p>
      </div>
      <ol class="dp-steps">
        <li class="dp-step is-on" :aria-current="step === 1 ? 'step' : undefined">
          <b>1</b><span>{{ t('userDeposit.stepMethod') }}</span>
        </li>
        <li
          class="dp-step"
          :class="{ 'is-on': step === 2 }"
          :aria-current="step === 2 ? 'step' : undefined"
        >
          <b>2</b><span>{{ t('userDeposit.stepDetails') }}</span>
        </li>
      </ol>
    </header>
    <div class="ds-progress dp-progress">
      <span :style="{ '--v': step / 2 }"></span>
    </div>

    <div class="ds-swap-area">
      <Transition :name="stepTransition">
        <!-- STEP 1: payment method -->
        <section v-if="step === 1" id="methods-section" key="s1" class="dp-pane">
          <div class="dp-pane-head">
            <h2 class="ds-section-title">
              {{ t('userDeposit.selectPaymentMethod') || 'Select a Payment Method' }}
            </h2>
            <span v-if="paymentMethods.length" class="dp-count">{{
              t('userDeposit.methodsAvailable', { count: paymentMethods.length })
            }}</span>
          </div>

          <div v-if="loadingMethods" class="dp-methods" aria-hidden="true">
            <div v-for="n in 3" :key="n" class="ds-card dp-method">
              <span class="ds-skel" style="width: 44px; height: 44px; border-radius: 12px"></span>
              <span class="dp-method-main">
                <span class="ds-skel" style="width: 120px; height: 14px"></span>
                <span class="ds-skel" style="width: 70px; height: 10px; margin-top: 6px"></span>
              </span>
            </div>
          </div>

          <div v-else-if="paymentMethods.length === 0" class="ds-banner" role="status">
            <i class="ph ph-warning"></i>
            <div class="ds-banner-text">{{ t('userDeposit.noMethodsAvailable') }}</div>
          </div>

          <div
            v-else
            class="dp-methods"
            role="radiogroup"
            :aria-label="t('userDeposit.selectPaymentMethod')"
          >
            <button
              v-for="(method, i) in paymentMethods"
              :key="method.id"
              type="button"
              role="radio"
              class="ds-card dp-method ds-press ds-rise"
              :class="{ 'is-on': selectedMethod?.id === method.id }"
              :style="{ '--i': i }"
              :aria-checked="selectedMethod?.id === method.id"
              @click="selectMethod(method)"
            >
              <span class="dp-method-icon">
                <img
                  v-if="method.icon_url && !iconFailed(method)"
                  :src="method.icon_url"
                  :alt="method.label"
                  @error="markIconFailed(method)"
                />
                <i v-else class="ph ph-wallet"></i>
              </span>
              <span class="dp-method-main">
                <span class="dp-method-title"
                  ><bdi>{{ method.label }}</bdi></span
                >
                <span class="dp-method-sub ds-ltr">{{ method.slug }}</span>
              </span>
              <span class="dp-radio" aria-hidden="true"></span>
            </button>
          </div>

          <RouterLink :to="{ name: 'user.withdraw' }" class="ds-link-btn dp-switch">{{
            t('userDeposit.withdrawInstead')
          }}</RouterLink>

          <div class="dp-actions">
            <button
              type="button"
              class="ds-btn ds-btn-primary ds-btn-lg"
              :disabled="!selectedMethod"
              @click="goToNext"
            >
              <span class="ds-btn-label">{{ t('userDeposit.next') }}</span>
              <i class="ph ph-arrow-right ds-flip-rtl"></i>
            </button>
          </div>
        </section>

        <!-- STEP 2: details and form -->
        <section v-else id="deposit-details" key="s2" class="dp-pane">
          <!-- The chosen method -->
          <div class="ds-card dp-method is-on is-head">
            <span class="dp-method-icon">
              <img
                v-if="selectedMethod.icon_url && !iconFailed(selectedMethod)"
                :src="selectedMethod.icon_url"
                :alt="selectedMethod.label"
                @error="markIconFailed(selectedMethod)"
              />
              <i v-else class="ph ph-wallet"></i>
            </span>
            <span class="dp-method-main">
              <span class="dp-method-title"
                ><bdi>{{ selectedMethod.label }}</bdi></span
              >
              <span class="dp-method-sub ds-ltr">{{ selectedMethod.slug }}</span>
            </span>
            <button type="button" class="ds-btn ds-btn-ghost ds-btn-sm" @click="goBack">
              <i class="ph ph-arrow-left ds-flip-rtl"></i>
              <span class="ds-btn-label">{{ t('userDeposit.change') }}</span>
            </button>
          </div>

          <div v-if="selectedMethod.instructions" class="ds-banner ds-info">
            <i class="ph ph-info"></i>
            <div class="ds-banner-text dp-pre" dir="auto">{{ selectedMethod.instructions }}</div>
          </div>

          <!-- Pay Now (payment-link methods) -->
          <div v-if="payLinks.length" class="dp-paylinks">
            <a
              v-for="link in payLinks"
              :key="link.key"
              :href="link.href"
              target="_blank"
              rel="noopener noreferrer"
              class="ds-btn ds-btn-primary ds-btn-lg ds-btn-block"
            >
              <i class="ph ph-arrow-square-out"></i>
              <span class="ds-btn-label">{{
                payLinks.length > 1
                  ? `${t('userDeposit.payNow')} — ${link.label}`
                  : t('userDeposit.payNow')
              }}</span>
            </a>
          </div>

          <!-- Account details to send to -->
          <div v-if="infoFields.length" class="ds-card dp-fields">
            <div v-for="field in infoFields" :key="field.key" class="dp-field">
              <div class="dp-field-main">
                <span class="dp-field-label">{{ field.label }}</span>
                <span v-if="field.value" class="dp-field-value"
                  ><bdi>{{ field.value }}</bdi></span
                >
                <span v-else class="dp-field-value is-empty">{{ field.placeholder || '—' }}</span>
              </div>
              <button
                v-if="field.value"
                type="button"
                class="ds-icon-btn ds-sm dp-copy"
                :title="t('userDeposit.copy')"
                :aria-label="`${t('userDeposit.copy')}: ${field.label}`"
                @click="copyToClipboard(field.value)"
              >
                <i class="ph ph-copy"></i>
              </button>
            </div>
          </div>

          <div class="ds-banner">
            <i class="ph ph-warning"></i>
            <div class="ds-banner-text">{{ t('userDeposit.warningIncorrectAddress') }}</div>
          </div>

          <!-- The request -->
          <section class="dp-form">
            <h3 class="dp-form-title">
              <i class="ph ph-pencil-simple-line"></i>{{ t('userDeposit.submitButton') }}
            </h3>

            <div class="ds-field">
              <label for="dp-amount" class="ds-field-label"
                >{{ t('userDeposit.amountLabel') }} <span class="dp-req">*</span></label
              >
              <div class="ds-input-wrap">
                <InputNumber
                  v-model="depositForm.amount"
                  input-id="dp-amount"
                  mode="currency"
                  currency="USD"
                  :min="0"
                  :placeholder="t('userDeposit.amountPlaceholder')"
                  :pt="{ root: { class: 'ds-num-field' } }"
                />
              </div>
              <div class="dp-chips">
                <button
                  v-for="value in QUICK_AMOUNTS"
                  :key="value"
                  type="button"
                  class="ds-chip ds-ltr"
                  :class="{ 'is-active': depositForm.amount === value }"
                  @click="depositForm.amount = value"
                >
                  ${{ value.toLocaleString('en-US') }}
                </button>
              </div>
            </div>

            <div class="ds-field">
              <label for="dp-txn" class="ds-field-label"
                >{{ t('userDeposit.transactionId') }}
                <span class="ds-t-3">({{ t('userDeposit.optional') }})</span></label
              >
              <div class="ds-input-wrap">
                <input
                  id="dp-txn"
                  v-model="depositForm.txn_id"
                  class="ds-input"
                  maxlength="255"
                  :dir="depositForm.txn_id ? 'ltr' : undefined"
                  :placeholder="t('userDeposit.txnIdPlaceholder')"
                />
              </div>
            </div>

            <div class="ds-field">
              <span class="ds-field-label"
                >{{ t('userDeposit.paymentProof') }} <span class="dp-req">*</span></span
              >
              <div
                class="ds-card ds-upload"
                :class="{
                  'has-file': depositForm.payment_proof,
                  'is-inline': isDesktop || depositForm.payment_proof,
                }"
              >
                <span class="ds-upload-icon">
                  <i :class="['ph', depositForm.payment_proof ? 'ph-check' : 'ph-receipt']"></i>
                </span>
                <span class="ds-upload-main">
                  <template v-if="depositForm.payment_proof">
                    <span class="ds-upload-title"
                      ><bdi>{{ fileLabel }}</bdi></span
                    >
                    <span class="ds-upload-sub ds-ltr">{{
                      fileSize(depositForm.payment_proof)
                    }}</span>
                  </template>
                  <template v-else>
                    <span class="ds-upload-title">{{ t('userDeposit.chooseFile') }}</span>
                    <span class="ds-upload-sub">{{ t('userDeposit.uploadReceiptHint') }}</span>
                  </template>
                </span>
                <button
                  v-if="depositForm.payment_proof"
                  type="button"
                  class="ds-icon-btn ds-sm"
                  :title="t('userDeposit.removeFile')"
                  :aria-label="t('userDeposit.removeFile')"
                  @click="removeFile"
                >
                  <i class="ph ph-x"></i>
                </button>
                <FileUpload
                  v-else
                  mode="basic"
                  accept="image/jpeg,image/jpg,image/png,application/pdf"
                  :maxFileSize="5 * 1024 * 1024"
                  :chooseLabel="t('userDeposit.chooseFile')"
                  choose-icon="ph ph-upload-simple"
                  :auto="true"
                  customUpload
                  @select="onFileSelect"
                />
              </div>
            </div>
          </section>

          <div class="dp-actions is-split">
            <button type="button" class="ds-btn ds-btn-secondary ds-btn-lg" @click="goBack">
              <i class="ph ph-arrow-left ds-flip-rtl"></i>
              <span class="ds-btn-label">{{ t('userDeposit.back') }}</span>
            </button>
            <button
              type="button"
              class="ds-btn ds-btn-primary ds-btn-lg"
              :class="{ 'is-loading': submitting }"
              :disabled="!canSubmit || submitting"
              @click="submitDeposit"
            >
              <span class="ds-btn-label">{{ t('userDeposit.submitDeposit') }}</span>
              <i class="ph ph-check-circle"></i>
            </button>
          </div>
        </section>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
/* ======================== App layout ======================== */
.dp {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 8px var(--gutter) 0;
}
.dp-head {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.dp-sub {
  font-size: 13px;
  color: var(--text-2);
}
.dp-steps {
  display: flex;
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.dp-step {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 550;
  color: var(--text-3);
  transition: color var(--d-base) ease;
}
.dp-step b {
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
.dp-step.is-on {
  color: var(--text);
}
.dp-step.is-on b {
  background: var(--accent);
  color: var(--on-accent);
}
[dir='rtl'] .dp-progress > span {
  transform-origin: 100% 50%;
}
.dp-pane {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-top: 6px;
  /* the page scrolls a step into view; keep it clear of the fixed top bar */
  scroll-margin-top: calc(var(--ds-shell-top) + 12px);
}
.dp-pane-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}
.dp-pane-head .ds-section-title {
  margin: 0;
}
.dp-count {
  flex: none;
  font-size: 12.5px;
  color: var(--text-3);
}

/* Methods (mockup: method rows) */
.dp-methods {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
}
.dp-method {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 12px 14px;
  text-align: start;
  color: inherit;
  border: 1.5px solid var(--line);
  box-shadow: none;
  transition:
    border-color var(--d-fast) ease,
    background-color var(--d-fast) ease;
}
.ds-card.dp-method.is-on {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 6%, var(--bg-raised));
}
.dp-method.is-head {
  border-color: var(--line);
  background: var(--bg-raised);
}
.dp-method-icon {
  flex: none;
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  overflow: hidden;
  border-radius: 12px;
  background: var(--fill);
  color: var(--accent-text);
  font-size: 22px;
}
.dp-method-icon img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.dp-method-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.dp-method-title {
  font-size: 15px;
  font-weight: 600;
}
.dp-method-sub {
  font-size: 12px;
  color: var(--text-3);
  text-align: start;
}
.dp-radio {
  flex: none;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2px solid var(--line-strong);
  transition:
    border-color var(--d-fast) ease,
    border-width var(--d-fast) ease;
}
.dp-method.is-on .dp-radio {
  border: 7px solid var(--accent);
}
.dp-switch {
  align-self: flex-start;
  margin: 0;
}

/* Details */
.dp-pre {
  white-space: pre-line;
}
.dp-paylinks {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dp-fields {
  padding: 2px 16px;
  box-shadow: none;
}
.dp-field {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 0;
}
.dp-field + .dp-field {
  border-top: 1px solid var(--line);
}
.dp-field-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.dp-field-label {
  font-size: 12px;
  color: var(--text-3);
}
.dp-field-value {
  font-family: var(--font-mono, ui-monospace, monospace);
  font-size: 14px;
  font-weight: 550;
  overflow-wrap: anywhere;
}
.dp-field-value.is-empty {
  font-family: inherit;
  font-style: italic;
  font-weight: 400;
  color: var(--text-3);
}
.dp-copy {
  flex: none;
  background: var(--fill);
}

/* Form */
.dp-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.dp-form-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 620;
}
.dp-form-title i {
  color: var(--accent-text);
}
.dp-req {
  color: var(--down);
}
.dp-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}
.dp-actions {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
  padding-top: 4px;
}
.dp-actions.is-split {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

/* ======================== Website layout ======================== */
.dp.is-desk {
  padding: 0;
}
.dp.is-desk .dp-head {
  flex-direction: row;
  align-items: flex-end;
  justify-content: space-between;
}
.dp.is-desk .dp-sub {
  margin-top: 4px;
  font-size: 14px;
}
.dp.is-desk .dp-methods {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.dp.is-desk .dp-form {
  padding: 22px 24px;
  border-radius: var(--r-card);
  background: var(--bg-raised);
  border: 1px solid var(--line);
  box-shadow: var(--shadow-card);
}
html:not(.dark) .dp.is-desk .dp-form {
  border-color: rgb(16 20 28 / 0.05);
}
.dp.is-desk .dp-actions {
  display: flex;
  justify-content: flex-end;
}
.dp.is-desk .dp-actions.is-split {
  justify-content: space-between;
}
</style>
