<script setup>
import { reactive, computed, ref, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSiteSettingsStore } from '@/stores/siteSettings'
import { useAuthStore } from '@/stores/auth'
import Dropdown from 'primevue/dropdown'

const { t } = useI18n()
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

const applyProgram = (program) => {
  if (!program) return
  form.programName = program.name
  form.rateType = program.rate_type === 'daily' ? 'daily' : 'monthly'
  form.monthlyRate = Number(program.monthly_rate) || 0
  form.lockDays = Number(program.lock_days) || 0
  if (minAmount.value > 0 && positive(form.amount) < minAmount.value) {
    form.amount = minAmount.value
  }
}

const fetchPrograms = async () => {
  try {
    const resp = await window.API.post('/get-ai-programs', {})
    programs.value = Array.isArray(resp.data) ? resp.data : []
    if (programs.value.length) {
      selectedProgramId.value = programs.value[0].id
      applyProgram(programs.value[0])
    }
  } catch (e) {
    console.error('Failed to load AI programs:', e)
  } finally {
    programsLoaded.value = true
  }
}

// --- The logged-in client's own admin-assigned plans (view only) ---
const myInvestments = ref([])
const hasMyInvestments = computed(() => myInvestments.value.length > 0)

const fetchMyInvestments = async () => {
  if (!authStore.isLoggedIn) return // protected endpoint — only call when signed in
  try {
    const resp = await window.API.post('/my-ai-investments', {})
    myInvestments.value = Array.isArray(resp.data?.data) ? resp.data.data : []
  } catch (e) {
    console.error('Failed to load your AI plans:', e)
  }
}

const formatDate = (iso, withTime = false) => {
  if (!iso) return '—'
  try {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    }).format(new Date(iso))
  } catch {
    return '—'
  }
}

onMounted(() => {
  fetchPrograms()
  fetchMyInvestments()
})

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

// Interest earned in one full period (one day for daily, one month for monthly).
const perPeriodInterest = computed(() => amount.value * rateFraction.value)
// Daily / monthly figures shown in the summary cards, derived from the period.
const dailyInterest = computed(() =>
  isDaily.value ? perPeriodInterest.value : perPeriodInterest.value / DAYS_PER_MONTH,
)
const monthlyInterest = computed(() =>
  isDaily.value ? perPeriodInterest.value * DAYS_PER_MONTH : perPeriodInterest.value,
)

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
</script>

<template>
  <div class="min-h-screen bg-surface-900 text-white">
    <!-- Hero -->
    <section class="relative overflow-hidden border-b border-surface-800">
      <div
        class="absolute inset-0 bg-gradient-to-br from-primary-600/10 via-surface-900 to-surface-900"
      ></div>
      <div class="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 text-center">
        <span
          class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-500/10 border border-primary-500/30 text-primary-300 text-sm font-semibold mb-5"
        >
          <i class="pi pi-microchip-ai"></i>
          {{ t('ai.badge') }}
        </span>
        <h1 class="text-3xl sm:text-5xl font-bold mb-4">{{ t('ai.title') }}</h1>
        <p class="max-w-2xl mx-auto text-surface-300 text-base sm:text-lg">
          {{ t('ai.subtitle') }}
        </p>
      </div>
    </section>

    <!-- My AI Plans (the signed-in client's admin-assigned plans) -->
    <section v-if="hasMyInvestments" class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14">
      <h2 class="text-lg font-semibold mb-4 flex items-center gap-2">
        <i class="pi pi-wallet text-primary-400"></i>
        {{ t('ai.mine.title') }}
      </h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          v-for="inv in myInvestments"
          :key="inv.id"
          class="bg-surface-800 border border-surface-700 rounded-2xl p-5 sm:p-6"
        >
          <div class="flex items-center justify-between gap-3 mb-4">
            <div class="min-w-0">
              <div class="font-semibold text-white truncate">{{ inv.program_name }}</div>
              <div class="text-xs text-surface-400">
                {{ Number(inv.rate) }}% ·
                {{ inv.rate_type === 'daily' ? t('ai.dailyPlan') : t('ai.monthlyPlan') }}
              </div>
            </div>
            <span
              class="shrink-0 text-[10px] font-semibold uppercase tracking-wide px-2 py-1 rounded-full border"
              :class="
                inv.status === 'active'
                  ? 'bg-green-500/15 text-green-400 border-green-500/30'
                  : 'bg-surface-700 text-surface-300 border-surface-600'
              "
            >
              {{ inv.status === 'active' ? t('ai.mine.active') : t('ai.mine.cancelled') }}
            </span>
          </div>

          <div class="grid grid-cols-3 gap-3 mb-4">
            <div class="bg-surface-900/60 rounded-lg p-3">
              <p class="text-[10px] uppercase tracking-wide text-surface-400 mb-1">{{ t('ai.mine.principalLocked') }}</p>
              <p class="text-sm font-semibold">{{ formatCurrency(inv.principal) }}</p>
            </div>
            <div class="bg-surface-900/60 rounded-lg p-3">
              <p class="text-[10px] uppercase tracking-wide text-surface-400 mb-1">{{ t('ai.mine.totalEarned') }}</p>
              <p class="text-sm font-semibold text-green-400">+{{ formatCurrency(inv.total_earned) }}</p>
            </div>
            <div class="bg-surface-900/60 rounded-lg p-3">
              <p class="text-[10px] uppercase tracking-wide text-surface-400 mb-1">{{ t('ai.mine.nextPayout') }}</p>
              <p class="text-sm font-semibold">{{ inv.status === 'active' ? formatDate(inv.next_payout_at) : '—' }}</p>
            </div>
          </div>

          <div v-if="inv.payouts && inv.payouts.length">
            <p class="text-[10px] uppercase tracking-wide text-surface-400 mb-2">{{ t('ai.mine.recentPayouts') }}</p>
            <ul class="space-y-1">
              <li
                v-for="(p, idx) in inv.payouts.slice(0, 5)"
                :key="idx"
                class="flex items-center justify-between text-xs"
              >
                <span class="text-surface-400">{{ formatDate(p.paid_at, true) }}</span>
                <span class="font-medium text-green-400">+{{ formatCurrency(p.amount) }}</span>
              </li>
            </ul>
          </div>
          <p v-else class="text-xs text-surface-500">{{ t('ai.mine.noPayouts') }}</p>
        </div>
      </div>
    </section>

    <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
        <!-- Inputs -->
        <div class="bg-surface-800 border border-surface-700 rounded-2xl p-6 sm:p-8">
          <h2 class="text-lg font-semibold mb-6 flex items-center gap-2">
            <i class="pi pi-sliders-h text-primary-400"></i>
            {{ t('ai.configure') }}
          </h2>

          <div class="space-y-5">
            <!-- Program (admin-configured) -->
            <div>
              <label
                :for="hasPrograms ? 'ai-program-select' : 'ai-program-name'"
                class="block text-sm font-medium text-surface-300 mb-2"
                >{{ t('ai.program') }}</label
              >
              <!-- Admin programs available: pick one; its rate + lock are applied -->
              <Dropdown
                v-if="hasPrograms"
                v-model="selectedProgramId"
                :options="programs"
                optionLabel="name"
                optionValue="id"
                inputId="ai-program-select"
                @change="applyProgram(selectedProgram)"
                class="w-full"
                :pt="{
                  root: { class: '!bg-surface-900 !border !border-surface-700 !rounded-lg' },
                  input: { class: '!text-white !py-2.5 !px-4' },
                  trigger: { class: '!text-surface-400 !pe-3' },
                  panel: { class: '!bg-surface-800 !border !border-surface-700 !rounded-lg !mt-1 !shadow-xl' },
                  item: { class: '!text-white hover:!bg-surface-700' },
                }"
              >
                <template #option="{ option }">
                  <div class="flex items-center justify-between gap-3 w-full">
                    <span class="font-medium">{{ option.name }}</span>
                    <span class="text-xs text-surface-400"
                      >{{ Number(option.monthly_rate) }}% · {{ option.lock_days
                      }}{{ t('ai.dayShort') }}</span
                    >
                  </div>
                </template>
              </Dropdown>
              <p
                v-if="hasPrograms && selectedProgram?.description"
                class="text-xs text-surface-400 mt-2"
              >
                {{ selectedProgram.description }}
              </p>
              <!-- No programs configured yet: free-text fallback -->
              <input
                v-else
                id="ai-program-name"
                v-model="form.programName"
                type="text"
                :placeholder="t('ai.programNamePlaceholder')"
                class="w-full bg-surface-900 border border-surface-700 rounded-lg px-4 py-2.5 text-white placeholder:text-surface-500 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
              />
            </div>

            <!-- Amount -->
            <div>
              <label for="ai-amount" class="block text-sm font-medium text-surface-300 mb-2">{{
                t('ai.amount')
              }}</label>
              <div class="relative">
                <span
                  class="absolute inset-y-0 start-0 flex items-center ps-4 text-surface-400 text-sm font-medium pointer-events-none"
                >
                  {{ currencyCode }}
                </span>
                <input
                  id="ai-amount"
                  v-model.number="form.amount"
                  type="number"
                  :min="minAmount || 0"
                  step="100"
                  class="w-full bg-surface-900 border border-surface-700 rounded-lg ps-16 pe-4 py-2.5 text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                />
              </div>
              <p v-if="minAmount > 0" class="text-xs text-surface-400 mt-2">
                {{ t('ai.minAmountHint', { amount: formatCurrency(minAmount) }) }}
              </p>
            </div>

            <!-- Monthly rate + Lock period (locked to the selected program) -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  for="ai-monthly-rate"
                  class="flex items-center gap-1.5 text-sm font-medium text-surface-300 mb-2"
                >
                  {{ t('ai.monthlyRate') }}
                  <i v-if="hasPrograms" class="pi pi-lock text-[10px] text-surface-500"></i>
                </label>
                <div class="relative">
                  <input
                    id="ai-monthly-rate"
                    v-model.number="form.monthlyRate"
                    type="number"
                    min="0"
                    step="0.1"
                    :readonly="hasPrograms"
                    :class="[
                      'w-full border border-surface-700 rounded-lg ps-4 pe-10 py-2.5 outline-none transition-colors',
                      hasPrograms
                        ? 'bg-surface-800 text-surface-300 cursor-not-allowed'
                        : 'bg-surface-900 text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500',
                    ]"
                  />
                  <span
                    class="absolute inset-y-0 end-0 flex items-center pe-4 text-surface-400 text-sm font-medium pointer-events-none"
                    >%</span
                  >
                </div>
              </div>
              <div>
                <label
                  for="ai-lock-days"
                  class="flex items-center gap-1.5 text-sm font-medium text-surface-300 mb-2"
                >
                  {{ t('ai.lockPeriod') }}
                  <i v-if="hasPrograms" class="pi pi-lock text-[10px] text-surface-500"></i>
                </label>
                <div class="relative">
                  <input
                    id="ai-lock-days"
                    v-model.number="form.lockDays"
                    type="number"
                    min="0"
                    step="1"
                    :readonly="hasPrograms"
                    :class="[
                      'w-full border border-surface-700 rounded-lg ps-4 pe-16 py-2.5 outline-none transition-colors',
                      hasPrograms
                        ? 'bg-surface-800 text-surface-300 cursor-not-allowed'
                        : 'bg-surface-900 text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500',
                    ]"
                  />
                  <span
                    class="absolute inset-y-0 end-0 flex items-center pe-4 text-surface-400 text-sm font-medium pointer-events-none"
                    >{{ t('ai.days') }}</span
                  >
                </div>
              </div>
            </div>
            <p v-if="hasPrograms" class="text-xs text-surface-500 -mt-2">{{ t('ai.lockedNote') }}</p>

            <!-- Interest model -->
            <div>
              <label class="block text-sm font-medium text-surface-300 mb-2">{{
                t('ai.interestModel')
              }}</label>
              <div class="grid grid-cols-2 gap-2 bg-surface-900 border border-surface-700 rounded-lg p-1">
                <button
                  type="button"
                  class="py-2 rounded-md text-sm font-medium transition-colors"
                  :class="
                    form.model === 'simple'
                      ? 'bg-primary-600 text-on-primary'
                      : 'text-surface-300 hover:text-white'
                  "
                  @click="form.model = 'simple'"
                >
                  {{ t('ai.simple') }}
                </button>
                <button
                  type="button"
                  class="py-2 rounded-md text-sm font-medium transition-colors"
                  :class="
                    form.model === 'compound'
                      ? 'bg-primary-600 text-on-primary'
                      : 'text-surface-300 hover:text-white'
                  "
                  @click="form.model = 'compound'"
                >
                  {{ t('ai.compound') }}
                </button>
              </div>
              <p class="text-xs text-surface-400 mt-2">
                {{ form.model === 'simple' ? t('ai.simpleHint') : t('ai.compoundHint') }}
              </p>
            </div>

            <button
              type="button"
              class="text-sm text-primary-400 hover:text-primary-300 transition-colors inline-flex items-center gap-1.5"
              @click="resetExample"
            >
              <i class="pi pi-replay"></i>
              {{ t('ai.resetExample') }}
            </button>
          </div>
        </div>

        <!-- Results -->
        <div class="space-y-6">
          <!-- Headline numbers -->
          <div class="bg-surface-800 border border-surface-700 rounded-2xl p-6 sm:p-8">
            <div class="flex items-center justify-between mb-6">
              <h2 class="text-lg font-semibold flex items-center gap-2">
                <i class="pi pi-chart-line text-primary-400"></i>
                {{ t('ai.results') }}
              </h2>
              <div class="flex items-center gap-2 max-w-[65%]">
                <span
                  class="text-[10px] font-semibold uppercase tracking-wide px-2 py-1 rounded-full bg-surface-700 text-surface-200 border border-surface-600 whitespace-nowrap"
                >
                  {{ isDaily ? t('ai.dailyPlan') : t('ai.monthlyPlan') }}
                </span>
                <span
                  v-if="form.programName"
                  class="text-xs font-medium px-3 py-1 rounded-full bg-primary-500/15 text-primary-300 border border-primary-500/30 truncate"
                >
                  {{ form.programName }}
                </span>
              </div>
            </div>

            <!-- Accrual highlight -->
            <div
              class="bg-gradient-to-br from-primary-600/15 to-surface-900 border border-primary-500/30 rounded-xl p-5 mb-5"
            >
              <p class="text-sm text-surface-300 mb-1">
                {{ isDaily ? t('ai.firstDayAccrual') : t('ai.firstMonthAccrual') }}
              </p>
              <p class="text-3xl font-bold text-primary-300">+ {{ formatCurrency(perPeriodInterest) }}</p>
              <p class="text-xs text-surface-400 mt-1">
                {{
                  isDaily
                    ? t('ai.firstDayNote')
                    : t('ai.firstMonthNote', { total: formatCurrency(amount + perPeriodInterest) })
                }}
              </p>
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div class="bg-surface-900/60 rounded-lg p-4">
                <p class="text-xs text-surface-400 mb-1">{{ t('ai.monthlyInterest') }}</p>
                <p class="text-lg font-semibold">{{ formatCurrency(monthlyInterest) }}</p>
              </div>
              <div class="bg-surface-900/60 rounded-lg p-4">
                <p class="text-xs text-surface-400 mb-1">{{ t('ai.dailyInterest') }}</p>
                <p class="text-lg font-semibold">{{ formatCurrency(dailyInterest) }}</p>
              </div>
              <div class="bg-surface-900/60 rounded-lg p-4">
                <p class="text-xs text-surface-400 mb-1">{{ t('ai.totalInterest') }}</p>
                <p class="text-lg font-semibold text-primary-300">{{ formatCurrency(totalInterest) }}</p>
              </div>
              <div class="bg-surface-900/60 rounded-lg p-4">
                <p class="text-xs text-surface-400 mb-1">{{ t('ai.projectedTotal') }}</p>
                <p class="text-lg font-semibold text-primary-300">{{ formatCurrency(projectedTotal) }}</p>
              </div>
            </div>

            <!-- Lock status -->
            <div class="flex items-start gap-3 mt-5 bg-surface-900/60 rounded-lg p-4">
              <i class="pi pi-lock text-primary-400 mt-0.5"></i>
              <div>
                <p class="text-sm font-medium">{{ formatCurrency(amount) }} {{ t('ai.principalLocked') }}</p>
                <p class="text-xs text-surface-400">
                  {{ t('ai.lockedFor', { days: lockDays }) }}
                </p>
              </div>
            </div>
          </div>

          <!-- Schedule -->
          <div
            v-if="schedule.length"
            class="bg-surface-800 border border-surface-700 rounded-2xl p-6 sm:p-8"
          >
            <h2 class="text-lg font-semibold mb-4 flex items-center gap-2">
              <i class="pi pi-calendar text-primary-400"></i>
              {{ t('ai.schedule') }}
            </h2>
            <div class="overflow-x-auto -mx-2">
              <table class="w-full text-sm">
                <thead>
                  <tr class="text-surface-400 border-b border-surface-700">
                    <th class="font-medium py-2 px-2 text-start">
                      {{ isDaily ? t('ai.day') : t('ai.month') }}
                    </th>
                    <th class="font-medium py-2 px-2 text-end">{{ t('ai.interest') }}</th>
                    <th class="font-medium py-2 px-2 text-end">{{ t('ai.cumulative') }}</th>
                    <th class="font-medium py-2 px-2 text-end">{{ t('ai.balance') }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="row in schedule"
                    :key="row.period"
                    class="border-b border-surface-800 last:border-0"
                  >
                    <td class="py-2 px-2">
                      <span class="font-medium">{{ row.period }}</span>
                      <span v-if="!isDaily" class="text-surface-500 text-xs ms-1"
                        >({{ row.day }}{{ t('ai.dayShort') }})</span
                      >
                      <span v-if="row.partial" class="text-surface-500 text-xs ms-1">·{{ t('ai.partial') }}</span>
                    </td>
                    <td class="py-2 px-2 text-end text-primary-300">+ {{ formatCurrency(row.interest) }}</td>
                    <td class="py-2 px-2 text-end text-surface-300">{{ formatCurrency(row.cumulative) }}</td>
                    <td class="py-2 px-2 text-end font-medium">{{ formatCurrency(row.balance) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-if="truncatedSchedule" class="text-xs text-surface-500 mt-3">
              {{ t('ai.scheduleTruncated', { max: MAX_SCHEDULE_ROWS }) }}
            </p>
          </div>

          <!-- Early withdrawal / break lock -->
          <div class="bg-surface-800 border border-surface-700 rounded-2xl p-6 sm:p-8">
            <h2 class="text-lg font-semibold mb-2 flex items-center gap-2">
              <i class="pi pi-exclamation-triangle text-yellow-400"></i>
              {{ t('ai.earlyBreak') }}
            </h2>
            <p class="text-sm text-surface-400 mb-5">{{ t('ai.earlyBreakDesc') }}</p>

            <div>
              <label for="ai-refund-amount" class="block text-sm font-medium text-surface-300 mb-2">{{
                t('ai.refundAmount')
              }}</label>
              <div class="relative">
                <span
                  class="absolute inset-y-0 start-0 flex items-center ps-4 text-surface-400 text-sm font-medium pointer-events-none"
                >
                  {{ currencyCode }}
                </span>
                <input
                  id="ai-refund-amount"
                  v-model.number="form.refundAmount"
                  type="number"
                  min="0"
                  step="50"
                  :placeholder="'0'"
                  class="w-full bg-surface-900 border border-surface-700 rounded-lg ps-16 pe-4 py-2.5 text-white placeholder:text-surface-500 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                />
              </div>
            </div>

            <div class="grid grid-cols-2 gap-4 mt-5">
              <div class="bg-surface-900/60 rounded-lg p-4">
                <p class="text-xs text-surface-400 mb-1">{{ t('ai.clientReceives') }}</p>
                <p class="text-lg font-semibold text-green-400">{{ formatCurrency(refund) }}</p>
              </div>
              <div class="bg-surface-900/60 rounded-lg p-4">
                <p class="text-xs text-surface-400 mb-1">{{ t('ai.forfeited') }}</p>
                <p class="text-lg font-semibold text-red-400">{{ formatCurrency(forfeited) }}</p>
              </div>
            </div>
            <p class="text-xs text-surface-500 mt-3">{{ t('ai.earlyBreakNote') }}</p>
          </div>
        </div>
      </div>

      <p class="text-xs text-surface-500 text-center mt-10 max-w-2xl mx-auto">
        {{ t('ai.disclaimer') }}
      </p>
    </div>
  </div>
</template>
