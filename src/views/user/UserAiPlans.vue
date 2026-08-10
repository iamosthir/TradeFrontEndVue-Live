<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSiteSettingsStore } from '@/stores/siteSettings'

const { t } = useI18n()
const siteSettings = useSiteSettingsStore()

// A client can end up with an AI plan through two different back-end flows:
//   1. `ai_investments` — an admin assigns a program and locks the principal;
//      profit is credited as discrete payout rows (/my-ai-investments).
//   2. `plan_subscriptions` with plan_type 'ai' — the client applies from the AI
//      Technology / Packages pages and an admin approves it; profit accrues
//      daily instead of in payout rows (/my-plan-subscriptions).
// Both are "my AI plans" to the client, so we load both and normalise them into
// one shape for the cards below.
const rawInvestments = ref([])
const rawSubscriptions = ref([])
const loading = ref(true)
const loadError = ref(false)

const normalizeInvestment = (inv) => ({
  key: `inv-${inv.id}`,
  source: 'investment',
  program_name: inv.program_name,
  subtitle: `${Number(inv.rate) || 0}% · ${
    inv.rate_type === 'daily' ? t('ai.dailyPlan') : t('ai.monthlyPlan')
  }`,
  principal: inv.principal,
  total_earned: inv.total_earned,
  started_at: inv.started_at,
  next_payout_at: inv.next_payout_at,
  accrued_days: null,
  isActive: inv.status === 'active',
  statusLabel: inv.status === 'active' ? t('ai.mine.active') : t('ai.mine.cancelled'),
  payouts: inv.payouts || [],
})

// Only 'ai' subscriptions belong on this page; 'investment' ones are the
// packages shown elsewhere. Pending/Rejected applications are not plans yet, so
// they stay on the AI Technology page where they were applied for.
const normalizeSubscription = (sub) => ({
  key: `sub-${sub.id}`,
  source: 'subscription',
  program_name: sub.plan_name,
  subtitle:
    sub.daily_profit != null
      ? `${formatCurrency(sub.daily_profit)} · ${t('ai.dailyPlan')}`
      : t('ai.dailyPlan'),
  principal: sub.amount,
  total_earned: sub.total_accrued,
  started_at: sub.starts_on || sub.approved_at,
  // Daily accrual has no discrete payout schedule, so there is no next payout
  // date to show — the accrued-days count is the meaningful progress figure.
  next_payout_at: null,
  accrued_days: sub.accrued_days,
  isActive: sub.status === 'Approved',
  statusLabel: sub.status === 'Approved' ? t('ai.mine.active') : t('ai.mine.completed'),
  payouts: [],
})

const investments = computed(() => [
  ...rawInvestments.value.map(normalizeInvestment),
  ...rawSubscriptions.value
    .filter((s) => s.plan_type === 'ai' && ['Approved', 'Completed'].includes(s.status))
    .map(normalizeSubscription),
])

const activePlans = computed(() => investments.value.filter((i) => i.isActive))
const pastPlans = computed(() => investments.value.filter((i) => !i.isActive))
const hasAny = computed(() => investments.value.length > 0)

// Totals across the client's ACTIVE plans.
const totalLocked = computed(() =>
  activePlans.value.reduce((sum, i) => sum + (Number(i.principal) || 0), 0),
)
// Lifetime earnings include cancelled plans — the profit was really paid out.
const totalEarned = computed(() =>
  investments.value.reduce((sum, i) => sum + (Number(i.total_earned) || 0), 0),
)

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

const fetchPlans = async () => {
  loading.value = true
  loadError.value = false
  try {
    const [invResp, subResp] = await Promise.all([
      window.API.post('/my-ai-investments', {}),
      window.API.post('/my-plan-subscriptions', {}),
    ])
    rawInvestments.value = Array.isArray(invResp.data?.data) ? invResp.data.data : []
    rawSubscriptions.value = Array.isArray(subResp.data?.data) ? subResp.data.data : []
  } catch (e) {
    console.error('Failed to load AI plans:', e)
    loadError.value = true
  } finally {
    loading.value = false
  }
}

onMounted(fetchPlans)
</script>

<template>
  <div class="p-4 sm:p-8">
    <div class="mb-6">
      <h1 class="text-2xl font-bold flex items-center gap-2">
        <i class="pi pi-microchip-ai text-primary-400"></i>
        {{ t('ai.mine.title') }}
      </h1>
      <p class="text-sm text-surface-400 mt-1">{{ t('ai.mine.pageSubtitle') }}</p>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="space-y-4">
      <div class="h-24 bg-surface-700/40 rounded-xl animate-pulse"></div>
      <div class="h-40 bg-surface-700/40 rounded-xl animate-pulse"></div>
    </div>

    <!-- Error -->
    <div
      v-else-if="loadError"
      class="bg-surface-800 border border-surface-700 rounded-xl p-8 text-center"
    >
      <i class="pi pi-exclamation-triangle text-yellow-400 text-2xl mb-2 block"></i>
      <p class="text-sm text-surface-300">{{ t('ai.mine.loadError') }}</p>
      <button
        class="mt-4 bg-primary-600 hover:bg-primary-700 text-on-primary px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        @click="fetchPlans"
      >
        {{ t('ai.mine.retry') }}
      </button>
    </div>

    <!-- Empty: no plans at all -->
    <div
      v-else-if="!hasAny"
      class="bg-surface-800 border border-surface-700 rounded-xl p-10 text-center"
    >
      <i class="pi pi-inbox text-surface-500 text-3xl mb-3 block"></i>
      <p class="font-semibold text-surface-200">{{ t('ai.mine.emptyTitle') }}</p>
      <p class="text-sm text-surface-400 mt-1">{{ t('ai.mine.emptyMessage') }}</p>
    </div>

    <template v-else>
      <!-- Summary -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div class="bg-surface-800 border border-surface-700 rounded-xl p-4">
          <p class="text-xs text-surface-400 mb-1">{{ t('ai.mine.activeCount') }}</p>
          <p class="text-2xl font-bold">{{ activePlans.length }}</p>
        </div>
        <div class="bg-surface-800 border border-surface-700 rounded-xl p-4">
          <p class="text-xs text-surface-400 mb-1">{{ t('ai.mine.principalLocked') }}</p>
          <p class="text-2xl font-bold">{{ formatCurrency(totalLocked) }}</p>
        </div>
        <div class="bg-surface-800 border border-surface-700 rounded-xl p-4">
          <p class="text-xs text-surface-400 mb-1">{{ t('ai.mine.totalEarned') }}</p>
          <p class="text-2xl font-bold text-green-400">+{{ formatCurrency(totalEarned) }}</p>
        </div>
      </div>

      <!-- No ACTIVE plans (but has past ones) -->
      <div
        v-if="!activePlans.length"
        class="bg-surface-800 border border-surface-700 rounded-xl p-6 text-center mb-6"
      >
        <p class="text-sm text-surface-300">{{ t('ai.mine.noActive') }}</p>
      </div>

      <!-- Plans -->
      <div class="space-y-4">
        <div
          v-for="inv in [...activePlans, ...pastPlans]"
          :key="inv.key"
          class="bg-surface-800 border rounded-xl p-5 sm:p-6"
          :class="inv.isActive ? 'border-primary-500/40' : 'border-surface-700'"
        >
          <div class="flex items-center justify-between gap-3 mb-4">
            <div class="min-w-0">
              <div class="font-semibold text-white truncate">{{ inv.program_name }}</div>
              <div class="text-xs text-surface-400">{{ inv.subtitle }}</div>
            </div>
            <span
              class="shrink-0 text-[10px] font-semibold uppercase tracking-wide px-2 py-1 rounded-full border"
              :class="
                inv.isActive
                  ? 'bg-green-500/15 text-green-400 border-green-500/30'
                  : 'bg-surface-700 text-surface-300 border-surface-600'
              "
            >
              {{ inv.statusLabel }}
            </span>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            <div class="bg-surface-900/60 rounded-lg p-3">
              <p class="text-[10px] uppercase tracking-wide text-surface-400 mb-1">
                {{ t('ai.mine.principalLocked') }}
              </p>
              <p class="text-sm font-semibold">{{ formatCurrency(inv.principal) }}</p>
            </div>
            <div class="bg-surface-900/60 rounded-lg p-3">
              <p class="text-[10px] uppercase tracking-wide text-surface-400 mb-1">
                {{ t('ai.mine.totalEarned') }}
              </p>
              <p class="text-sm font-semibold text-green-400">
                +{{ formatCurrency(inv.total_earned) }}
              </p>
            </div>
            <div class="bg-surface-900/60 rounded-lg p-3">
              <p class="text-[10px] uppercase tracking-wide text-surface-400 mb-1">
                {{ t('ai.mine.started') }}
              </p>
              <p class="text-sm font-semibold">{{ formatDate(inv.started_at) }}</p>
            </div>
            <!-- Assigned plans pay on a schedule; applied plans accrue daily, so
                 each shows whichever progress figure it actually has. -->
            <div class="bg-surface-900/60 rounded-lg p-3">
              <p class="text-[10px] uppercase tracking-wide text-surface-400 mb-1">
                {{
                  inv.source === 'subscription' ? t('ai.mine.accruedDays') : t('ai.mine.nextPayout')
                }}
              </p>
              <p class="text-sm font-semibold">
                <template v-if="inv.source === 'subscription'">{{
                  inv.accrued_days ?? 0
                }}</template>
                <template v-else>{{
                  inv.isActive ? formatDate(inv.next_payout_at) : '—'
                }}</template>
              </p>
            </div>
          </div>

          <div v-if="inv.payouts && inv.payouts.length">
            <p class="text-[10px] uppercase tracking-wide text-surface-400 mb-2">
              {{ t('ai.mine.recentPayouts') }}
            </p>
            <ul class="space-y-1">
              <li
                v-for="(p, idx) in inv.payouts.slice(0, 8)"
                :key="idx"
                class="flex items-center justify-between text-xs border-b border-surface-800 last:border-0 pb-1 last:pb-0"
              >
                <span class="text-surface-400">{{ formatDate(p.paid_at, true) }}</span>
                <span class="font-medium text-green-400">+{{ formatCurrency(p.amount) }}</span>
              </li>
            </ul>
          </div>
          <p v-else class="text-xs text-surface-500">{{ t('ai.mine.noPayouts') }}</p>
        </div>
      </div>
    </template>
  </div>
</template>
