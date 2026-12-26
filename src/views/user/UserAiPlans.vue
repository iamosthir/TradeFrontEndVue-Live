<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSiteSettingsStore } from '@/stores/siteSettings'
import { useAuthStore } from '@/stores/auth'
import { usePlansStore } from '@/stores/plans'
import { useIsDesktop } from '@/composables/useBreakpoint'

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
// Plans from the last visit show at once; fetchPlans still runs every time and
// replaces them (see stores/plans.js).
const authStore = useAuthStore()
const plansStore = usePlansStore()
const keptInvestments = plansStore.getAiInvestments(authStore.user?.id)
const keptSubscriptions = plansStore.getSubscriptions(authStore.user?.id)
const hasKept = !!(keptInvestments && keptSubscriptions)

const rawInvestments = ref(hasKept ? keptInvestments : [])
const rawSubscriptions = ref(hasKept ? keptSubscriptions : [])
const loading = ref(!hasKept)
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
  // The skeleton only shows when there is nothing on screen yet
  const showing = !loadError.value && !loading.value
  loading.value = !showing
  loadError.value = false
  try {
    const [invResp, subResp] = await Promise.all([
      window.API.post('/my-ai-investments', {}),
      window.API.post('/my-plan-subscriptions', {}),
    ])
    rawInvestments.value = Array.isArray(invResp.data?.data) ? invResp.data.data : []
    rawSubscriptions.value = Array.isArray(subResp.data?.data) ? subResp.data.data : []
    plansStore.setAiInvestments(authStore.user?.id, rawInvestments.value)
    plansStore.setSubscriptions(authStore.user?.id, rawSubscriptions.value)
  } catch (e) {
    console.error('Failed to load AI plans:', e)
    // Plans already on screen stay there; the error shows when there are none
    if (!showing) loadError.value = true
  } finally {
    loading.value = false
  }
}

onMounted(fetchPlans)

// ---------------------------------------------------------------------------
// Design v2 — presentation only. Loading, the two plan sources, the totals and
// the formatting are the functions above.
// ---------------------------------------------------------------------------
const isDesktop = useIsDesktop()

// Subscriptions carry their lock length: with the days accrued it gives the
// progress bar (assigned plans show their next payout date instead, as before).
const lockDaysOf = (plan) => {
  if (plan.source !== 'subscription') return 0
  const raw = rawSubscriptions.value.find((s) => `sub-${s.id}` === plan.key)
  return Number(raw?.lock_days) || 0
}
const progressOf = (plan) => {
  const lock = lockDaysOf(plan)
  return lock ? Math.min(1, Math.max(0, (Number(plan.accrued_days) || 0) / lock)) : 0
}

// The subtitle is "rate · plan type" ("0.8% · Daily plan", "$4.25 · Daily plan"):
// the figure keeps its left-to-right order in Arabic
const subtitleParts = (subtitle) => {
  const at = (subtitle || '').indexOf(' · ')
  return at < 0 ? ['', subtitle || ''] : [subtitle.slice(0, at), subtitle.slice(at + 3)]
}
</script>

<template>
  <div class="aip" :class="{ 'is-desk': isDesktop }">
    <header class="aip-head">
      <h1 v-if="isDesktop" class="ds-h1">{{ t('ai.mine.title') }}</h1>
      <p class="aip-sub">{{ t('ai.mine.pageSubtitle') }}</p>
    </header>

    <!-- Loading -->
    <div v-if="loading" class="aip-body" aria-hidden="true">
      <div class="aip-stats">
        <div v-for="n in 3" :key="n" class="ds-stat">
          <span class="ds-skel" style="display: block; width: 70px; height: 10px"></span>
          <span
            class="ds-skel"
            style="display: block; width: 100px; height: 18px; margin-top: 8px"
          ></span>
        </div>
      </div>
      <div class="aip-plans">
        <div v-for="n in 2" :key="n" class="ds-card aip-plan">
          <span class="ds-skel" style="display: block; width: 140px; height: 16px"></span>
          <span
            class="ds-skel"
            style="display: block; width: 90px; height: 11px; margin-top: 8px"
          ></span>
          <span
            class="ds-skel"
            style="display: block; width: 160px; height: 28px; margin-top: 18px"
          ></span>
          <span class="ds-skel" style="display: block; height: 72px; margin-top: 16px"></span>
        </div>
      </div>
    </div>

    <!-- Error -->
    <div v-else-if="loadError" class="ds-card aip-state">
      <div class="ds-empty">
        <div class="ds-empty-icon aip-warn"><i class="ph ph-warning"></i></div>
        <div class="ds-empty-title">{{ t('ai.mine.loadError') }}</div>
        <button type="button" class="ds-btn ds-btn-primary" @click="fetchPlans">
          <i class="ph ph-arrow-clockwise"></i>
          <span class="ds-btn-label">{{ t('ai.mine.retry') }}</span>
        </button>
      </div>
    </div>

    <!-- Empty: no plans at all -->
    <div v-else-if="!hasAny" class="ds-card aip-state">
      <div class="ds-empty">
        <div class="ds-empty-icon"><i class="ph ph-cpu"></i></div>
        <div class="ds-empty-title">{{ t('ai.mine.emptyTitle') }}</div>
        <p class="ds-empty-text">{{ t('ai.mine.emptyMessage') }}</p>
      </div>
    </div>

    <div v-else class="aip-body">
      <!-- Totals -->
      <div class="aip-stats">
        <div class="ds-stat aip-stat-main">
          <div class="ds-stat-k">{{ t('ai.mine.principalLocked') }}</div>
          <div class="ds-stat-v">
            <span class="ds-ltr">{{ formatCurrency(totalLocked) }}</span>
          </div>
        </div>
        <div class="ds-stat">
          <div class="ds-stat-k">{{ t('ai.mine.activeCount') }}</div>
          <div class="ds-stat-v">
            <span class="ds-ltr">{{ activePlans.length }}</span>
          </div>
        </div>
        <div class="ds-stat">
          <div class="ds-stat-k">{{ t('ai.mine.totalEarned') }}</div>
          <div class="ds-stat-v ds-up">
            <span class="ds-ltr">+{{ formatCurrency(totalEarned) }}</span>
          </div>
        </div>
      </div>

      <!-- No active plans (but past ones) -->
      <div v-if="!activePlans.length" class="ds-banner ds-info" role="status">
        <i class="ph ph-info"></i>
        <div class="ds-banner-text">{{ t('ai.mine.noActive') }}</div>
      </div>

      <!-- Plans -->
      <div class="aip-plans">
        <article
          v-for="(inv, i) in [...activePlans, ...pastPlans]"
          :key="inv.key"
          class="ds-card aip-plan ds-rise"
          :class="{ 'is-past': !inv.isActive }"
          :style="{ '--i': i }"
        >
          <div class="aip-top">
            <div class="aip-name-wrap">
              <h3 class="aip-name">
                <bdi>{{ inv.program_name }}</bdi>
              </h3>
              <div class="aip-type">
                <template v-if="subtitleParts(inv.subtitle)[0]"
                  ><span class="ds-ltr">{{ subtitleParts(inv.subtitle)[0] }}</span> ·
                </template>
                <bdi>{{ subtitleParts(inv.subtitle)[1] }}</bdi>
              </div>
            </div>
            <span class="ds-pill ds-pill-sm" :class="{ 'ds-pill-up': inv.isActive }">{{
              inv.statusLabel
            }}</span>
          </div>

          <div class="aip-big">
            <span>{{ t('ai.mine.principalLocked') }}</span>
            <b
              ><span class="ds-ltr">{{ formatCurrency(inv.principal) }}</span></b
            >
          </div>

          <div
            v-if="lockDaysOf(inv)"
            class="ds-progress aip-progress"
            role="progressbar"
            :aria-label="t('ai.mine.accruedDays')"
            aria-valuemin="0"
            :aria-valuemax="lockDaysOf(inv)"
            :aria-valuenow="inv.accrued_days ?? 0"
          >
            <span :style="{ '--v': progressOf(inv) }"></span>
          </div>

          <dl class="aip-kv">
            <div class="ds-kv">
              <dt>{{ t('ai.mine.totalEarned') }}</dt>
              <dd class="ds-up">
                <span class="ds-ltr">+{{ formatCurrency(inv.total_earned) }}</span>
              </dd>
            </div>
            <div class="ds-kv">
              <dt>{{ t('ai.mine.started') }}</dt>
              <dd>
                <span class="ds-ltr">{{ formatDate(inv.started_at) }}</span>
              </dd>
            </div>
            <!-- Assigned plans pay on a schedule; applied plans accrue daily, so
                 each shows whichever progress figure it actually has. -->
            <div v-if="inv.source === 'subscription'" class="ds-kv">
              <dt>{{ t('ai.mine.accruedDays') }}</dt>
              <dd>
                <span class="ds-ltr"
                  >{{ inv.accrued_days ?? 0
                  }}<template v-if="lockDaysOf(inv)"> / {{ lockDaysOf(inv) }}</template></span
                >
              </dd>
            </div>
            <div v-else class="ds-kv">
              <dt>{{ t('ai.mine.nextPayout') }}</dt>
              <dd>
                <span class="ds-ltr">{{
                  inv.isActive ? formatDate(inv.next_payout_at) : '—'
                }}</span>
              </dd>
            </div>
          </dl>

          <div v-if="inv.payouts && inv.payouts.length" class="aip-payouts">
            <h4 class="aip-payouts-title">{{ t('ai.mine.recentPayouts') }}</h4>
            <div v-for="(p, idx) in inv.payouts.slice(0, 8)" :key="idx" class="ds-kv aip-payout">
              <span class="ds-k"
                ><span class="ds-ltr">{{ formatDate(p.paid_at, true) }}</span></span
              >
              <span class="ds-v ds-up"
                ><span class="ds-ltr">+{{ formatCurrency(p.amount) }}</span></span
              >
            </div>
          </div>
          <p v-else class="aip-none">{{ t('ai.mine.noPayouts') }}</p>
        </article>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ======================== App layout ======================== */
.aip {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 8px var(--gutter) 0;
}
.aip-sub {
  font-size: 13px;
  color: var(--text-2);
}
.aip-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

/* Totals: principal across the top, then the two counts */
.aip-stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.aip-stats .ds-stat {
  min-width: 0;
}
.aip-stat-main {
  grid-column: 1 / -1;
}
.aip-stat-main .ds-stat-v {
  font-size: 24px;
  font-weight: 650;
  letter-spacing: -0.02em;
}

.aip-state .ds-empty .ds-btn {
  margin-top: 18px;
}
.aip-warn {
  background: var(--warn-soft);
  color: var(--warn);
}

/* Plan cards (mockup: AI plan card) */
.aip-plans {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}
.aip-plan {
  padding: 16px 16px 12px;
}
.ds-card.aip-plan.is-past {
  box-shadow: none;
}
.aip-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.aip-name-wrap {
  min-width: 0;
}
.aip-name {
  font-size: 18px;
  font-weight: 650;
  letter-spacing: -0.02em;
  overflow-wrap: anywhere;
}
.aip-type {
  margin-top: 2px;
  font-size: 13px;
  color: var(--text-3);
}
.aip-big {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 14px 0 4px;
}
.aip-big > span {
  font-size: 13px;
  color: var(--text-3);
}
.aip-big b {
  font-size: 28px;
  font-weight: 650;
  letter-spacing: -0.03em;
}
.is-past .aip-big b {
  color: var(--text-2);
}
.aip-progress {
  margin-top: 10px;
}
[dir='rtl'] .aip-progress > span {
  transform-origin: 100% 50%;
}
.aip-kv {
  margin: 8px 0 0;
}
.aip-kv .ds-kv {
  padding: 10px 0;
  font-size: 14px;
}
.aip-payouts {
  margin-top: 6px;
  padding-top: 12px;
  border-top: 1px solid var(--line);
}
.aip-payouts-title {
  margin-bottom: 2px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-3);
}
.aip-payout {
  padding: 8px 0;
  font-size: 13.5px;
}
.aip-payout .ds-k {
  color: var(--text-2);
}
.aip-none {
  margin-top: 6px;
  padding-top: 12px;
  border-top: 1px solid var(--line);
  font-size: 13px;
  color: var(--text-3);
}

/* ======================== Website layout ======================== */
.aip.is-desk {
  padding: 0;
  gap: 18px;
}
.aip.is-desk .aip-sub {
  margin-top: 4px;
  font-size: 14px;
}
.aip.is-desk .aip-body {
  gap: 18px;
}
.aip.is-desk .aip-stats {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.aip.is-desk .aip-stat-main {
  grid-column: auto;
}
.aip.is-desk .ds-stat {
  padding: 16px 18px;
}
.aip.is-desk .ds-stat-v {
  font-size: 22px;
}
.aip.is-desk .aip-plans {
  gap: 14px;
}
/* Wide cards: the figures on one side, the payouts on the other */
.aip.is-desk .aip-plan {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  grid-template-rows: repeat(4, auto);
  align-content: start;
  column-gap: 28px;
  padding: 20px 22px 16px;
}
.aip.is-desk .aip-plan > * {
  grid-column: 1;
}
.aip.is-desk .aip-plan > .aip-payouts,
.aip.is-desk .aip-plan > .aip-none {
  grid-column: 2;
  grid-row: 1 / -1;
  margin: 0;
  padding: 0;
  padding-inline-start: 24px;
  border-top: 0;
  border-inline-start: 1px solid var(--line);
}
</style>
