<script setup>
import { reactive, computed, ref, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useToast } from 'primevue/usetoast'
import { useSiteSettingsStore } from '@/stores/siteSettings'
import { useAuthStore } from '@/stores/auth'
import InputNumber from 'primevue/inputnumber'
import DsSheet from '@/components/v2/DsSheet.vue'
import DsSeg from '@/components/v2/DsSeg.vue'
import { useIsDesktop } from '@/composables/useBreakpoint'
import { usePlansStore } from '@/stores/plans'

const { t } = useI18n()
const router = useRouter()
const toast = useToast()
const siteSettings = useSiteSettingsStore()
const authStore = useAuthStore()

// Cap the schedule table so an unusually long lock period can't render
// hundreds of rows.
const MAX_SCHEDULE_ROWS = 36
const DAYS_PER_MONTH = 30

// --- Form state (defaults match the example: $1000 @ 3%/mo, 30-day lock) ---
const form = reactive({
  programName: 'AI Growth',
  rateType: 'monthly', // 'daily' | 'monthly' — set from the selected program
  amount: 1000,
  monthlyRate: 3, // holds the rate value for the chosen period (per day OR per month)
  lockDays: 30,
  model: 'simple', // 'simple' | 'compound'
  refundAmount: null, // operator-set refund on early break
})

// --- Helpers ---
// Coerce to a finite, non-negative number (blank / invalid / negative -> 0).
const positive = (v) => {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : 0
}

// --- Admin-configured AI programs (loaded from the API) ---
// When programs exist, the rate + lock period are LOCKED to the selected
// program's admin values; the visitor only edits the amount. If none are
// configured yet, the page falls back to fully editable inputs.
const programs = ref([])
const selectedProgramId = ref(null)
const programsLoaded = ref(false)

const hasPrograms = computed(() => programs.value.length > 0)
const selectedProgram = computed(
  () => programs.value.find((p) => p.id === selectedProgramId.value) || null,
)
const minAmount = computed(() => positive(selectedProgram.value?.min_amount))

// Admin-authored checkpoints for the selected program (JSON array of strings).
// Reads `checkpoints`, falling back to `features`, and tolerates a JSON string.
const selectedProgramCheckpoints = computed(() => {
  let list = selectedProgram.value?.checkpoints ?? selectedProgram.value?.features
  if (typeof list === 'string') {
    try {
      list = JSON.parse(list)
    } catch {
      list = []
    }
  }
  return Array.isArray(list) ? list.filter((point) => point) : []
})

const applyProgram = (program) => {
  if (!program) return
  form.programName = program.name

  const daily = Number(program.daily_rate) || 0
  const monthly = Number(program.monthly_rate) || 0
  // Plan type: the program's explicit rate_type wins; otherwise infer it from
  // whichever rate the admin filled in. This is what makes a "1% daily" program
  // actually accrue per DAY (previously rateType was never set, so daily plans
  // were silently run as monthly and mislabeled).
  const type =
    program.rate_type === 'daily' || program.rate_type === 'monthly'
      ? program.rate_type
      : daily > 0
        ? 'daily'
        : 'monthly'
  form.rateType = type
  // form.monthlyRate holds the PER-PERIOD rate: % per DAY for daily plans, %
  // per MONTH for monthly plans. Fall back to the other field if the expected
  // one is empty, so the value is picked up regardless of which column it lands
  // in on the backend.
  form.monthlyRate = type === 'daily' ? daily || monthly : monthly || daily
  form.lockDays = Number(program.lock_days) || 0
  if (minAmount.value > 0 && positive(form.amount) < minAmount.value) {
    form.amount = minAmount.value
  }
}

// Programs and applications from the last visit show at once; the requests
// below still run every time and replace them (see stores/plans.js).
const plansStore = usePlansStore()

// Keep the program the user picked if it is still offered, otherwise the first
const selectProgram = () => {
  if (!programs.value.length) return
  const current = programs.value.find((p) => p.id === selectedProgramId.value)
  const program = current || programs.value[0]
  selectedProgramId.value = program.id
  applyProgram(program)
}

const fetchPrograms = async () => {
  try {
    const resp = await window.API.post('/get-ai-programs', {})
    programs.value = Array.isArray(resp.data) ? resp.data : []
    plansStore.aiPrograms = programs.value
    selectProgram()
  } catch (e) {
    console.error('Failed to load AI programs:', e)
  } finally {
    programsLoaded.value = true
  }
}

onMounted(() => {
  if (plansStore.aiPrograms) {
    programs.value = plansStore.aiPrograms
    selectProgram()
    programsLoaded.value = true
  }
  const keptSubscriptions = plansStore.getSubscriptions(authStore.user?.id)
  if (authStore.isLoggedIn && keptSubscriptions) mySubscriptions.value = keptSubscriptions
  fetchPrograms()
  fetchMySubscriptions()
})

// --- Apply for the selected program (requires admin approval) ---
const mySubscriptions = ref([])
const applyDialogVisible = ref(false)
const applyAmount = ref(null)
const applySubmitting = ref(false)

const fetchMySubscriptions = async () => {
  if (!authStore.isLoggedIn) return
  try {
    const resp = await window.API.post('/my-plan-subscriptions', {})
    const rows = resp.data?.data
    mySubscriptions.value = Array.isArray(rows) ? rows : []
    plansStore.setSubscriptions(authStore.user?.id, mySubscriptions.value)
  } catch (e) {
    console.error('Failed to load plan subscriptions:', e)
  }
}

const selectedProgramSubscription = computed(() => {
  if (!selectedProgram.value) return null
  return (
    mySubscriptions.value.find(
      (s) => s.plan_type === 'ai' && Number(s.plan_id) === Number(selectedProgram.value.id),
    ) || null
  )
})

const openApplyDialog = () => {
  if (!authStore.isLoggedIn) {
    toast.add({
      severity: 'info',
      summary: t('ai.loginRequired'),
      detail: t('ai.loginToApply'),
      life: 3000,
    })
    router.push({ name: 'login' })
    return
  }

  if (selectedProgramSubscription.value?.status === 'Pending') {
    toast.add({
      severity: 'info',
      summary: t('ai.applicationPending'),
      detail: t('ai.applicationPendingDetail'),
      life: 4000,
    })
    return
  }

  applyAmount.value = positive(form.amount) || minAmount.value || null
  applyDialogVisible.value = true
}

const submitApplication = async () => {
  if (!applyAmount.value || !selectedProgram.value) return

  applySubmitting.value = true
  try {
    await window.API.post('/apply-plan', {
      plan_type: 'ai',
      plan_id: selectedProgram.value.id,
      amount: applyAmount.value,
    })

    toast.add({
      severity: 'success',
      summary: t('ai.success'),
      detail: t('ai.applySuccess'),
      life: 5000,
    })

    applyDialogVisible.value = false
    await fetchMySubscriptions()
  } catch (e) {
    const message = e?.response?.data?.message || t('ai.applyFailed')
    toast.add({
      severity: 'error',
      summary: t('ai.error'),
      detail: message,
      life: 4000,
    })
  } finally {
    applySubmitting.value = false
  }
}

const resetExample = () => {
  form.model = 'simple'
  form.refundAmount = null
  if (hasPrograms.value && selectedProgram.value) {
    form.amount = minAmount.value > 0 ? minAmount.value : 1000
    applyProgram(selectedProgram.value)
  } else {
    form.programName = 'AI Growth'
    form.rateType = 'monthly'
    form.amount = 1000
    form.monthlyRate = 3
    form.lockDays = 30
  }
}

const currencyCode = computed(() => siteSettings.currencyCode || 'USD')

const formatCurrency = (value) => {
  const amount = Number(value) || 0
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currencyCode.value,
      maximumFractionDigits: 2,
    }).format(amount)
  } catch {
    return `${amount.toFixed(2)} ${currencyCode.value}`
  }
}

// --- Core calculations ---
// A plan is either DAILY or MONTHLY. The rate value (form.monthlyRate) is the
// rate PER PERIOD — per day for daily plans, per month for monthly plans — and
// accrual iterates over periods of `periodDays` length.
const isDaily = computed(() => form.rateType === 'daily')
const periodDays = computed(() => (isDaily.value ? 1 : DAYS_PER_MONTH))

const amount = computed(() => positive(form.amount))
const rateFraction = computed(() => positive(form.monthlyRate) / 100)
const lockDays = computed(() => Math.round(positive(form.lockDays)))

// Interest for one full period of this plan (one day for daily, one month for
// monthly). Also used by the "first period" note in the results panel.
const perPeriodInterest = computed(() => amount.value * rateFraction.value)
// Derive the per-day and per-month figures from the period so both are correct
// whether the plan is daily or monthly:
//   daily plan   -> perPeriod is the DAILY interest, monthly = daily * 30
//   monthly plan -> perPeriod is the MONTHLY interest, daily = monthly / 30
const dailyInterest = computed(() =>
  isDaily.value ? perPeriodInterest.value : perPeriodInterest.value / DAYS_PER_MONTH,
)
const monthlyInterest = computed(() => dailyInterest.value * DAYS_PER_MONTH)

// Month-by-month accrual over the ENTIRE lock period — drives the headline
// totals. Computed over the full term (no row cap) so long lock periods are
// not under-reported.
const fullSchedule = computed(() => {
  const rows = []
  if (amount.value <= 0 || lockDays.value <= 0) return rows

  const pDays = periodDays.value
  const fullPeriods = Math.floor(lockDays.value / pDays)
  const remainderDays = lockDays.value % pDays
  const totalPeriods = fullPeriods + (remainderDays > 0 ? 1 : 0)

  let balance = amount.value
  let cumulative = 0

  for (let i = 1; i <= totalPeriods; i++) {
    const isPartial = i === fullPeriods + 1 && remainderDays > 0
    const fractionOfPeriod = isPartial ? remainderDays / pDays : 1
    // Simple: interest always on the original principal.
    // Compound: interest on the running balance.
    const base = form.model === 'compound' ? balance : amount.value
    const interest = base * rateFraction.value * fractionOfPeriod

    cumulative += interest
    balance += interest

    rows.push({
      period: i,
      day: isPartial ? lockDays.value : i * pDays,
      partial: isPartial,
      interest,
      cumulative,
      balance,
    })
  }
  return rows
})

// The table only renders the first MAX_SCHEDULE_ROWS rows; the totals above
// always reflect the full term regardless of this display cap.
const schedule = computed(() => fullSchedule.value.slice(0, MAX_SCHEDULE_ROWS))
const truncatedSchedule = computed(() => fullSchedule.value.length > MAX_SCHEDULE_ROWS)

const totalInterest = computed(() => {
  const rows = fullSchedule.value
  return rows.length ? rows[rows.length - 1].cumulative : 0
})
const projectedTotal = computed(() => amount.value + totalInterest.value)

// --- Early withdrawal (break lock) ---
const refund = computed(() => positive(form.refundAmount))
const forfeited = computed(() => Math.max(0, amount.value - refund.value))

// ---------------------------------------------------------------------------
// Design v2 — presentation only. The requests, the calculations and the apply
// flow above are unchanged.
// ---------------------------------------------------------------------------
const isDesktop = useIsDesktop()

// App layout: Packages and AI Technology sit under one Plans tab, as in the
// mockup. Picking Packages opens its page (its own route and requests).
const plansTab = ref('ai')
// computed so the labels follow a language switch
const planTabs = computed(() => [
  { value: 'packages', label: t('common.packages') },
  { value: 'ai', label: t('common.aiTechnology') },
])
// replace, not push: the switch is part of one screen, so Back leaves Plans.
watch(plansTab, (value) => {
  if (value === 'packages') router.replace({ name: 'packages' })
})

// Program cards. Plan type and rate follow the same rule as applyProgram.
const programType = (program) =>
  program.rate_type === 'daily' || program.rate_type === 'monthly'
    ? program.rate_type
    : Number(program.daily_rate) > 0
      ? 'daily'
      : 'monthly'
const programRate = (program) => {
  const daily = Number(program.daily_rate) || 0
  const monthly = Number(program.monthly_rate) || 0
  return programType(program) === 'daily' ? daily || monthly : monthly || daily
}
const subscriptionOf = (program) =>
  mySubscriptions.value.find(
    (s) => s.plan_type === 'ai' && Number(s.plan_id) === Number(program.id),
  ) || null
const STATUS_PILL = {
  Pending: { pill: 'ds-pill-warn', icon: 'ph-clock', label: 'ai.applicationPending' },
  Approved: { pill: 'ds-pill-up', icon: 'ph-check-circle', label: 'ai.subscribed' },
  Rejected: { pill: 'ds-pill-down', icon: 'ph-x-circle', label: 'packages.status.rejected' },
  Completed: { pill: '', icon: 'ph-flag-checkered', label: 'ai.mine.completed' },
}

// "My AI Plans" strip: from the applications already loaded above.
const myAiTotals = computed(() => {
  const running = mySubscriptions.value.filter(
    (s) => s.plan_type === 'ai' && (s.status === 'Approved' || s.status === 'Completed'),
  )
  if (!running.length) return null
  return { earned: running.reduce((sum, s) => sum + (Number(s.total_accrued) || 0), 0) }
})

// Calculator sheet. Picking a program does what the old program dropdown did.
const calcOpen = ref(false)
const configure = (program) => {
  if (program && selectedProgramId.value !== program.id) {
    selectedProgramId.value = program.id
    applyProgram(selectedProgram.value)
  }
  calcOpen.value = true
}
const applyFromCalculator = () => {
  calcOpen.value = false
  openApplyDialog()
}

// Amount stepper: the browser's own step (100) and minimum
const amountEl = ref(null)
const stepAmount = (up) => {
  const el = amountEl.value
  if (!el) return
  if (up) el.stepUp()
  else el.stepDown()
  el.dispatchEvent(new Event('input', { bubbles: true }))
}

// Schedule and early withdrawal fold away inside the calculator
const openFold = ref(null)
const toggleFold = (name) => {
  openFold.value = openFold.value === name ? null : name
}
const modelOptions = computed(() => [
  { value: 'simple', label: t('ai.simple') },
  { value: 'compound', label: t('ai.compound') },
])
</script>

<template>
  <div :class="isDesktop ? 'ds-page' : 'ai'">
    <!-- Header -->
    <header v-if="isDesktop" class="ds-page-head">
      <div>
        <span class="ds-pill ds-pill-accent ai-badge"
          ><i class="ph ph-cpu"></i>{{ t('ai.badge') }}</span
        >
        <h1 class="ds-h1">{{ t('ai.title') }}</h1>
        <p class="ds-sub ai-intro">{{ t('ai.subtitle') }}</p>
      </div>
    </header>
    <template v-else>
      <header class="ai-head ds-pad">
        <h1 class="ai-title">{{ t('bottomNav.plans') }}</h1>
      </header>
      <div class="ds-pad ai-seg">
        <DsSeg v-model="plansTab" :options="planTabs" :label="t('bottomNav.plans')" />
      </div>
    </template>

    <div :class="isDesktop ? '' : 'ds-pad ai-body'">
      <!-- My AI plans -->
      <RouterLink
        v-if="myAiTotals"
        :to="{ name: 'user.ai-plans' }"
        class="ds-card ai-mine ds-press"
      >
        <span class="ai-mine-icon"><i class="ph ph-cpu"></i></span>
        <span class="ai-mine-main">
          <span class="ai-mine-title">{{ t('ai.mine.title') }}</span>
          <span class="ai-mine-sub"
            >{{ t('ai.mine.totalEarned') }}
            <b class="ds-up ds-ltr">+{{ formatCurrency(myAiTotals.earned) }}</b></span
          >
        </span>
        <i class="ph ph-caret-right ds-row-chev ds-flip-rtl"></i>
      </RouterLink>
      <p v-if="!isDesktop" class="ai-sub">{{ t('ai.subtitle') }}</p>

      <!-- Loading -->
      <div v-if="!programsLoaded" class="ai-list" aria-hidden="true">
        <div v-for="n in 2" :key="n" class="ds-card ai-prog">
          <div class="ds-skel" style="width: 120px; height: 18px"></div>
          <div class="ds-skel" style="width: 80px; height: 12px; margin-top: 8px"></div>
          <div class="ai-specs">
            <div class="ds-skel" style="height: 52px"></div>
            <div class="ds-skel" style="height: 52px"></div>
          </div>
        </div>
      </div>

      <div v-else class="ai-list">
        <!-- Admin-configured programs -->
        <article
          v-for="(program, index) in programs"
          :key="program.id"
          class="ds-card ai-prog ds-rise"
          :style="{ '--i': index }"
        >
          <div class="ai-top">
            <div class="ai-id">
              <h3 class="ai-name">
                <bdi>{{ program.name }}</bdi>
              </h3>
              <div class="ai-type">
                {{ programType(program) === 'daily' ? t('ai.dailyPlan') : t('ai.monthlyPlan') }}
              </div>
            </div>
            <div class="ai-rate">
              <b
                ><span class="ds-ltr">{{ programRate(program) }}%</span></b
              >
              <span>{{
                programType(program) === 'daily' ? t('ai.dailyRate') : t('ai.monthlyRate')
              }}</span>
            </div>
          </div>
          <p v-if="program.description" class="ai-desc">
            <bdi>{{ program.description }}</bdi>
          </p>
          <div class="ai-specs">
            <div>
              <span>{{ t('ai.lockPeriod') }}</span>
              <b>{{ program.lock_days }} {{ t('ai.days') }}</b>
            </div>
            <div>
              <span>{{ t('packages.dialog.minInvestment') }}</span>
              <b
                ><span class="ds-ltr">{{
                  positive(program.min_amount) ? formatCurrency(program.min_amount) : '-'
                }}</span></b
              >
            </div>
          </div>
          <div class="ai-actions">
            <span
              v-if="subscriptionOf(program) && STATUS_PILL[subscriptionOf(program).status]"
              class="ds-pill"
              :class="STATUS_PILL[subscriptionOf(program).status].pill"
            >
              <i :class="['ph', STATUS_PILL[subscriptionOf(program).status].icon]"></i
              >{{ t(STATUS_PILL[subscriptionOf(program).status].label) }}
            </span>
            <span v-else></span>
            <button type="button" class="ds-btn ds-btn-tint ds-btn-sm" @click="configure(program)">
              <i class="ph ph-sliders-horizontal"></i>
              <span class="ds-btn-label">{{ t('ai.configure') }}</span>
            </button>
          </div>
        </article>

        <!-- No programs configured yet: the calculator with every input open -->
        <article v-if="!hasPrograms" class="ds-card ai-prog ds-rise">
          <div class="ai-top">
            <div class="ai-id">
              <h3 class="ai-name">
                <bdi>{{ form.programName || t('ai.programNamePlaceholder') }}</bdi>
              </h3>
              <div class="ai-type">{{ isDaily ? t('ai.dailyPlan') : t('ai.monthlyPlan') }}</div>
            </div>
            <div class="ai-rate">
              <b
                ><span class="ds-ltr">{{ positive(form.monthlyRate) }}%</span></b
              >
              <span>{{ isDaily ? t('ai.dailyRate') : t('ai.monthlyRate') }}</span>
            </div>
          </div>
          <div class="ai-specs">
            <div>
              <span>{{ t('ai.lockPeriod') }}</span>
              <b>{{ lockDays }} {{ t('ai.days') }}</b>
            </div>
            <div>
              <span>{{ t('ai.amount') }}</span>
              <b
                ><span class="ds-ltr">{{ formatCurrency(amount) }}</span></b
              >
            </div>
          </div>
          <div class="ai-actions">
            <span></span>
            <button type="button" class="ds-btn ds-btn-tint ds-btn-sm" @click="configure(null)">
              <i class="ph ph-sliders-horizontal"></i>
              <span class="ds-btn-label">{{ t('ai.configure') }}</span>
            </button>
          </div>
        </article>
      </div>

      <p class="ai-disclaimer">{{ t('ai.disclaimer') }}</p>
    </div>

    <!-- ======================== Calculator ======================== -->
    <DsSheet v-model:open="calcOpen" :title="form.programName || t('ai.configure')" large>
      <div class="ds-stack-16">
        <div class="ai-calc-tags">
          <span class="ds-pill">{{ isDaily ? t('ai.dailyPlan') : t('ai.monthlyPlan') }}</span>
          <span v-if="hasPrograms" class="ds-pill ds-pill-accent"
            ><span class="ds-ltr">{{ positive(form.monthlyRate) }}%</span></span
          >
        </div>

        <!-- Program details from the admin panel -->
        <template v-if="hasPrograms">
          <p v-if="selectedProgram?.description" class="ds-t-2 ai-calc-desc">
            <bdi>{{ selectedProgram.description }}</bdi>
          </p>
          <div v-if="selectedProgramCheckpoints.length">
            <div class="ds-field-label">{{ t('ai.checkpoints') }}</div>
            <ul class="ai-points">
              <li v-for="(point, idx) in selectedProgramCheckpoints" :key="idx">
                <i class="ph-fill ph-check-circle"></i><span dir="auto">{{ point }}</span>
              </li>
            </ul>
          </div>
        </template>
        <!-- No programs: the name is free text -->
        <div v-else class="ds-field">
          <label for="ai-program-name" class="ds-field-label">{{ t('ai.program') }}</label>
          <div class="ds-input-wrap">
            <input
              id="ai-program-name"
              v-model="form.programName"
              type="text"
              class="ds-input"
              :placeholder="t('ai.programNamePlaceholder')"
            />
          </div>
        </div>

        <!-- Amount -->
        <div class="ds-field">
          <label for="ai-amount" class="ds-field-label">{{ t('ai.amount') }}</label>
          <div class="ds-input-wrap ai-amount-wrap">
            <span class="ds-input-affix">{{ currencyCode }}</span>
            <input
              id="ai-amount"
              ref="amountEl"
              v-model.number="form.amount"
              type="number"
              inputmode="decimal"
              :min="minAmount || 0"
              step="100"
              class="ds-input ds-ltr ai-number"
            />
            <button
              type="button"
              class="ai-step"
              :aria-label="t('ai.amountDown')"
              @click="stepAmount(false)"
            >
              <i class="ph ph-minus"></i>
            </button>
            <button
              type="button"
              class="ai-step"
              :aria-label="t('ai.amountUp')"
              @click="stepAmount(true)"
            >
              <i class="ph ph-plus"></i>
            </button>
          </div>
          <p v-if="minAmount > 0" class="ds-field-help">
            {{ t('ai.minAmountHint', { amount: formatCurrency(minAmount) }) }}
          </p>
        </div>

        <!-- Rate and lock period (set by the program when there is one) -->
        <div class="ds-grid-2 ai-pair">
          <div class="ds-field">
            <label for="ai-monthly-rate" class="ds-field-label ai-label">
              {{ isDaily ? t('ai.dailyRate') : t('ai.monthlyRate') }}
              <i v-if="hasPrograms" class="ph ph-lock-simple"></i>
            </label>
            <div class="ds-input-wrap" :class="{ 'is-readonly': hasPrograms }">
              <input
                id="ai-monthly-rate"
                v-model.number="form.monthlyRate"
                type="number"
                inputmode="decimal"
                min="0"
                step="0.1"
                :readonly="hasPrograms"
                class="ds-input ds-ltr ai-number"
              />
              <span class="ds-input-affix">%</span>
            </div>
          </div>
          <div class="ds-field">
            <label for="ai-lock-days" class="ds-field-label ai-label">
              {{ t('ai.lockPeriod') }}
              <i v-if="hasPrograms" class="ph ph-lock-simple"></i>
            </label>
            <div class="ds-input-wrap" :class="{ 'is-readonly': hasPrograms }">
              <input
                id="ai-lock-days"
                v-model.number="form.lockDays"
                type="number"
                inputmode="numeric"
                min="0"
                step="1"
                :readonly="hasPrograms"
                class="ds-input ds-ltr ai-number"
              />
              <span class="ds-input-affix">{{ t('ai.days') }}</span>
            </div>
          </div>
        </div>
        <p v-if="hasPrograms" class="ds-field-help ai-locked-note">{{ t('ai.lockedNote') }}</p>

        <!-- Interest model -->
        <div class="ds-field">
          <span class="ds-field-label">{{ t('ai.interestModel') }}</span>
          <DsSeg v-model="form.model" :options="modelOptions" :label="t('ai.interestModel')" />
          <p class="ds-field-help">
            {{ form.model === 'simple' ? t('ai.simpleHint') : t('ai.compoundHint') }}
          </p>
        </div>

        <!-- Results -->
        <section class="ds-card ai-results" :aria-label="t('ai.results')">
          <div class="ai-big">
            <span>{{ t('ai.projectedTotal') }}</span>
            <b
              ><span class="ds-ltr">{{ formatCurrency(projectedTotal) }}</span></b
            >
          </div>
          <dl class="ai-kvs">
            <div class="ds-kv">
              <dt>{{ t('ai.firstMonthAccrual') }}</dt>
              <dd class="ds-up ds-ltr">+ {{ formatCurrency(monthlyInterest) }}</dd>
            </div>
            <div class="ds-kv">
              <dt>{{ t('ai.monthlyInterest') }}</dt>
              <dd class="ds-ltr">{{ formatCurrency(monthlyInterest) }}</dd>
            </div>
            <div class="ds-kv">
              <dt>{{ t('ai.dailyInterest') }}</dt>
              <dd class="ds-ltr">{{ formatCurrency(dailyInterest) }}</dd>
            </div>
            <div class="ds-kv">
              <dt>{{ t('ai.totalInterest') }}</dt>
              <dd class="ds-up ds-ltr">{{ formatCurrency(totalInterest) }}</dd>
            </div>
          </dl>
        </section>

        <div class="ds-banner">
          <i class="ph ph-lock-simple"></i>
          <div>
            <div class="ds-banner-title">
              <span class="ds-ltr">{{ formatCurrency(amount) }}</span> {{ t('ai.principalLocked') }}
            </div>
            <div class="ds-banner-text">{{ t('ai.lockedFor', { days: lockDays }) }}</div>
          </div>
        </div>

        <!-- This program's application -->
        <div
          v-if="hasPrograms && selectedProgramSubscription"
          class="ds-banner"
          :class="{
            'ds-info':
              selectedProgramSubscription.status === 'Approved' ||
              selectedProgramSubscription.status === 'Completed',
            'ds-danger': selectedProgramSubscription.status === 'Rejected',
          }"
        >
          <i
            class="ph"
            :class="{
              'ph-clock': selectedProgramSubscription.status === 'Pending',
              'ph-check-circle': selectedProgramSubscription.status === 'Approved',
              'ph-x-circle': selectedProgramSubscription.status === 'Rejected',
              'ph-flag-checkered': selectedProgramSubscription.status === 'Completed',
            }"
          ></i>
          <div class="ds-banner-text">
            <template v-if="selectedProgramSubscription.status === 'Pending'">{{
              t('ai.applicationPendingDetail')
            }}</template>
            <template v-else-if="selectedProgramSubscription.status === 'Approved'">
              {{ t('ai.subscribed') }}
              <template v-if="selectedProgramSubscription.daily_profit">
                —
                {{
                  t('ai.earningDaily', {
                    amount: formatCurrency(selectedProgramSubscription.daily_profit),
                    date: selectedProgramSubscription.ends_on || '',
                  })
                }}
              </template>
            </template>
            <template v-else-if="selectedProgramSubscription.status === 'Completed'">{{
              t('ai.completedDetail', {
                total: formatCurrency(selectedProgramSubscription.total_accrued || 0),
              })
            }}</template>
            <template v-else>{{ t('ai.applicationRejected') }}</template>
          </div>
        </div>

        <!-- Accrual schedule -->
        <section v-if="schedule.length" class="ds-card ai-fold-card">
          <button
            type="button"
            class="ai-fold"
            :aria-expanded="openFold === 'schedule'"
            aria-controls="ai-schedule"
            @click="toggleFold('schedule')"
          >
            <i class="ph ph-calendar-dots"></i>
            <span>{{ t('ai.schedule') }}</span>
            <i
              class="ph ph-caret-down ai-caret"
              :class="{ 'is-open': openFold === 'schedule' }"
            ></i>
          </button>
          <div class="ds-reveal" :class="{ 'is-open': openFold === 'schedule' }">
            <div id="ai-schedule">
              <div class="ai-table-wrap">
                <table class="ds-table ai-table">
                  <thead>
                    <tr>
                      <th>{{ isDaily ? t('ai.day') : t('ai.month') }}</th>
                      <th class="ds-num">{{ t('ai.interest') }}</th>
                      <th class="ds-num">{{ t('ai.cumulative') }}</th>
                      <th class="ds-num">{{ t('ai.balance') }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="row in schedule" :key="row.period">
                      <td>
                        <b>{{ row.period }}</b>
                        <span class="ds-t-3 ai-day"
                          >({{ row.day }}{{ t('ai.dayShort') }})<template v-if="row.partial">
                            · {{ t('ai.partial') }}</template
                          ></span
                        >
                      </td>
                      <td class="ds-num ds-up ds-ltr">+ {{ formatCurrency(row.interest) }}</td>
                      <td class="ds-num ds-t-2 ds-ltr">{{ formatCurrency(row.cumulative) }}</td>
                      <td class="ds-num ds-ltr ai-strong">{{ formatCurrency(row.balance) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p v-if="truncatedSchedule" class="ds-field-help ai-fold-note">
                {{ t('ai.scheduleTruncated', { max: MAX_SCHEDULE_ROWS }) }}
              </p>
            </div>
          </div>
        </section>

        <!-- Early withdrawal -->
        <section class="ds-card ai-fold-card">
          <button
            type="button"
            class="ai-fold"
            :aria-expanded="openFold === 'early'"
            aria-controls="ai-early"
            @click="toggleFold('early')"
          >
            <i class="ph ph-warning ai-warn"></i>
            <span>{{ t('ai.earlyBreak') }}</span>
            <i class="ph ph-caret-down ai-caret" :class="{ 'is-open': openFold === 'early' }"></i>
          </button>
          <div class="ds-reveal" :class="{ 'is-open': openFold === 'early' }">
            <div id="ai-early" class="ai-early">
              <p class="ds-t-2 ai-calc-desc">{{ t('ai.earlyBreakDesc') }}</p>
              <div class="ds-field">
                <label for="ai-refund-amount" class="ds-field-label">{{
                  t('ai.refundAmount')
                }}</label>
                <div class="ds-input-wrap">
                  <span class="ds-input-affix">{{ currencyCode }}</span>
                  <input
                    id="ai-refund-amount"
                    v-model.number="form.refundAmount"
                    type="number"
                    inputmode="decimal"
                    min="0"
                    step="50"
                    placeholder="0"
                    class="ds-input ds-ltr ai-number"
                  />
                </div>
              </div>
              <div class="ai-specs">
                <div>
                  <span>{{ t('ai.clientReceives') }}</span>
                  <b class="ds-up"
                    ><span class="ds-ltr">{{ formatCurrency(refund) }}</span></b
                  >
                </div>
                <div>
                  <span>{{ t('ai.forfeited') }}</span>
                  <b class="ds-down"
                    ><span class="ds-ltr">{{ formatCurrency(forfeited) }}</span></b
                  >
                </div>
              </div>
              <p class="ds-field-help">{{ t('ai.earlyBreakNote') }}</p>
            </div>
          </div>
        </section>

        <button type="button" class="ds-link-btn ai-reset" @click="resetExample">
          <i class="ph ph-arrow-counter-clockwise"></i>{{ t('ai.resetExample') }}
        </button>
      </div>

      <template v-if="hasPrograms" #foot>
        <button
          type="button"
          class="ds-btn ds-btn-primary ds-btn-lg ds-btn-block"
          :disabled="selectedProgramSubscription?.status === 'Pending'"
          @click="applyFromCalculator"
        >
          <i
            :class="[
              'ph',
              selectedProgramSubscription?.status === 'Pending' ? 'ph-clock' : 'ph-arrow-right',
              'ds-flip-rtl',
            ]"
          ></i>
          <span class="ds-btn-label">{{
            selectedProgramSubscription?.status === 'Pending'
              ? t('ai.applicationPending')
              : t('ai.apply')
          }}</span>
        </button>
      </template>
    </DsSheet>

    <!-- ======================== Apply ======================== -->
    <DsSheet
      v-model:open="applyDialogVisible"
      :title="t('ai.applyTitle', { name: selectedProgram?.name })"
    >
      <div class="ds-stack-16">
        <p class="ds-t-2 ai-calc-desc">{{ t('ai.applyDesc') }}</p>
        <dl class="ds-card ai-sheet-kv">
          <div class="ds-kv">
            <dt>{{ t('ai.program') }}</dt>
            <dd>
              <bdi>{{ selectedProgram?.name }}</bdi>
            </dd>
          </div>
          <div class="ds-kv">
            <dt>{{ isDaily ? t('ai.dailyRate') : t('ai.monthlyRate') }}</dt>
            <dd class="ds-ltr">{{ positive(form.monthlyRate) }}%</dd>
          </div>
          <div class="ds-kv">
            <dt>{{ t('ai.lockPeriod') }}</dt>
            <dd>{{ selectedProgram?.lock_days }} {{ t('ai.days') }}</dd>
          </div>
        </dl>
        <div class="ds-field">
          <label for="ai-apply-amount" class="ds-field-label">{{ t('ai.applyAmountLabel') }}</label>
          <div class="ds-input-wrap">
            <InputNumber
              v-model="applyAmount"
              input-id="ai-apply-amount"
              mode="currency"
              currency="USD"
              locale="en-US"
              :min="minAmount || 0.01"
              :pt="{ root: { class: 'ds-num-field' } }"
            />
          </div>
          <p v-if="minAmount > 0" class="ds-field-help">
            {{ t('ai.minAmountHint', { amount: formatCurrency(minAmount) }) }}
          </p>
        </div>
      </div>
      <template #foot>
        <div class="ds-grid-2">
          <button
            type="button"
            class="ds-btn ds-btn-secondary ds-btn-lg"
            :disabled="applySubmitting"
            @click="applyDialogVisible = false"
          >
            {{ t('ai.applyCancel') }}
          </button>
          <button
            type="button"
            class="ds-btn ds-btn-primary ds-btn-lg"
            :class="{ 'is-loading': applySubmitting }"
            :disabled="applySubmitting || !applyAmount"
            @click="submitApplication"
          >
            <span class="ds-btn-label">{{ t('ai.applyConfirm') }}</span>
          </button>
        </div>
      </template>
    </DsSheet>
  </div>
</template>

<style scoped>
/* ======================== App layout ======================== */
.ai {
  padding-bottom: 16px;
}
@media (min-width: 768px) {
  .ai {
    max-width: 720px;
    margin: 0 auto;
  }
}
.ai-head {
  padding-top: 4px;
}
.ai-title {
  font-size: 32px;
  line-height: 1.1;
  font-weight: 650;
  letter-spacing: -0.028em;
}
.ai-seg {
  margin-top: 14px;
}
.ai-body {
  margin-top: 18px;
}
.ai-sub {
  margin-bottom: 16px;
  padding-inline: 4px;
  font-size: 13px;
  color: var(--text-2);
}
.ai-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.ai-disclaimer {
  margin-top: 16px;
  padding-inline: 4px;
  font-size: 12px;
  color: var(--text-3);
}

/* ---- My AI plans strip (mockup: ai-mine) ---- */
.ai-mine {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
  padding: 14px;
  color: inherit;
}
.ai-mine-icon {
  flex: none;
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  border-radius: 12px;
  background: var(--accent-soft);
  color: var(--accent-text);
  font-size: 20px;
}
.ai-mine-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.ai-mine-title {
  font-size: 15px;
  font-weight: 600;
}
.ai-mine-sub {
  font-size: 13px;
  color: var(--text-2);
}

/* ---- Program card (mockup: ai-prog) ---- */
.ai-prog {
  padding: 18px;
}
.ai-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.ai-id {
  min-width: 0;
}
.ai-name {
  font-size: 20px;
  font-weight: 650;
  letter-spacing: -0.02em;
}
.ai-type {
  font-size: 13px;
  color: var(--text-3);
}
.ai-rate {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  text-align: end;
}
.ai-rate b {
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--up);
}
.ai-rate > span {
  font-size: 11.5px;
  color: var(--text-3);
}
.ai-desc {
  margin-top: 10px;
  font-size: 13.5px;
  color: var(--text-2);
}
.ai-specs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 16px;
}
.ai-specs > div:not(.ds-skel) {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: 10px 12px;
  border-radius: var(--r-tile);
  background: var(--fill);
}
html.dark .ai-specs > div:not(.ds-skel) {
  background: rgb(255 255 255 / 0.035);
}
.ai-specs > div > span {
  font-size: 11.5px;
  color: var(--text-3);
}
.ai-specs b {
  font-size: 14px;
  font-weight: 620;
}
.ai-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 14px;
}
.ai-actions > .ds-btn {
  margin-inline-start: auto;
}

/* ---- Calculator ---- */
.ai-calc-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.ai-calc-desc {
  font-size: 14px;
}
.ai-points {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  font-size: 14px;
  color: var(--text-2);
}
.ai-points li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.ai-points i {
  flex: none;
  margin-top: 2px;
  font-size: 16px;
  color: var(--up);
}
.ai-pair {
  align-items: end;
}
.ai-label {
  display: flex;
  align-items: center;
  gap: 6px;
}
.ai-label i {
  font-size: 13px;
  color: var(--text-3);
}
/* number fields: no browser spinners (the amount has its own buttons) */
.ai-number {
  -moz-appearance: textfield;
  appearance: textfield;
}
.ai-number::-webkit-outer-spin-button,
.ai-number::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
[dir='rtl'] .ai-number {
  text-align: right;
}
.ai-amount-wrap {
  padding-inline-end: 6px;
}
.ai-step {
  flex: none;
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  border-radius: var(--r-pill);
  background: var(--bg-raised);
  color: var(--text);
  font-size: 17px;
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.08);
  transition: transform var(--d-fast) ease;
}
.ai-step:active {
  transform: scale(0.92);
}
html.dark .ai-step {
  background: rgb(255 255 255 / 0.08);
}
.ai-results {
  padding: 6px 16px 4px;
  box-shadow: none;
}
.ai-big {
  display: flex;
  flex-direction: column;
  padding: 10px 0 12px;
}
.ai-big > span {
  font-size: 13px;
  color: var(--text-3);
}
.ai-big b {
  font-size: 30px;
  font-weight: 650;
  letter-spacing: -0.03em;
}
.ai-kvs {
  margin: 0;
  border-top: 1px solid var(--line);
}
.ai-fold-card {
  box-shadow: none;
  overflow: hidden;
}
.ai-fold {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 52px;
  padding: 0 16px;
  font-size: 15px;
  font-weight: 600;
  text-align: start;
}
.ai-fold > span {
  flex: 1;
}
.ai-fold > i:first-child {
  font-size: 19px;
  color: var(--text-2);
}
.ai-fold > .ai-warn {
  color: var(--warn);
}
.ai-caret {
  color: var(--text-3);
  transition: transform 300ms var(--ease-ios);
}
.ai-caret.is-open {
  transform: rotate(180deg);
}
.ai-table-wrap {
  overflow-x: auto;
  border-top: 1px solid var(--line);
}
.ai-table {
  font-size: 13px;
}
.ai-table :is(th, td) {
  white-space: nowrap;
}
.ai-day {
  margin-inline-start: 4px;
  font-size: 12px;
}
.ai-strong {
  font-weight: 600;
}
.ai-fold-note {
  padding: 0 16px 12px;
}
.ai-early {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 0 16px 16px;
}
.ai-early .ai-specs {
  margin-top: 0;
}
.ai-reset {
  align-self: flex-start;
  gap: 6px;
  margin: 0;
}
.ai-sheet-kv {
  margin: 0;
  padding: 4px 16px;
  box-shadow: none;
}

/* ======================== Website layout ======================== */
.ai-badge {
  margin-bottom: 10px;
}
.ai-intro {
  max-width: 62ch;
}
.ds-page .ai-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
  align-items: start;
}
.ds-page .ai-prog {
  padding: 22px;
}
.ds-page .ai-mine {
  max-width: 520px;
  margin-bottom: 20px;
}
.ds-page .ai-disclaimer {
  margin-top: 24px;
  padding: 0;
}
</style>
