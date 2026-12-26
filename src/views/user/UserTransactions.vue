<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { refreshAccountSummary, refreshFinancialLogs } from '@/utils/initiateTradeDashboard'
import moment from 'moment'
import { useI18n } from 'vue-i18n'
import DsSheet from '@/components/v2/DsSheet.vue'
import DsSeg from '@/components/v2/DsSeg.vue'
import { useIsDesktop } from '@/composables/useBreakpoint'

const store = useTradeDashboardStore()

const activeTab = ref('deposits')
const refreshing = ref(false)

const proofDialog = ref(false)
const proofUrl = ref('')

const deposits = computed(() => store.accountSummary?.deposits || [])
const withdrawals = computed(() => store.accountSummary?.withdrawals || [])

// "Others" tab — the full /financial-logs feed (deposits, AI invest/profit, etc.),
// newest first.
const financeLogs = computed(() =>
  [...(store.financialLogs || [])].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
)

const totalDeposited = computed(() =>
  deposits.value
    .filter((d) => /processed|approved|completed/i.test(d.status || ''))
    .reduce((sum, d) => sum + parseFloat(d.amount || 0), 0),
)

const totalWithdrawn = computed(() =>
  withdrawals.value
    .filter((w) => /approved|completed|processed/i.test(w.status || ''))
    .reduce((sum, w) => sum + parseFloat(w.amount || 0), 0),
)

const pendingDepositsCount = computed(
  () => deposits.value.filter((d) => /pending/i.test(d.status || '')).length,
)
const pendingWithdrawalsCount = computed(
  () => withdrawals.value.filter((w) => /pending/i.test(w.status || '')).length,
)

const formatDate = (date) => (date ? moment(date).format('D MMM YYYY, HH:mm') : '—')

// Maps a finance-log `type` to a display label, icon and pill color. Falls back
// to a title-cased version of the raw type for anything not explicitly listed.
const typeMeta = (type) => {
  const key = (type || '').toLowerCase()
  const map = {
    deposit: {
      label: 'Deposit',
      icon: 'pi-arrow-down',
      pill: 'bg-green-500/15 text-green-300 border border-green-500/30',
    },
    withdraw: {
      label: 'Withdrawal',
      icon: 'pi-arrow-up',
      pill: 'bg-red-500/15 text-red-300 border border-red-500/30',
    },
    withdrawal: {
      label: 'Withdrawal',
      icon: 'pi-arrow-up',
      pill: 'bg-red-500/15 text-red-300 border border-red-500/30',
    },
    ai_invest: {
      label: 'AI Investment',
      icon: 'pi-lock',
      pill: 'bg-primary-500/15 text-primary-300 border border-primary-500/30',
    },
    ai_profit: {
      label: 'AI Profit',
      icon: 'pi-chart-line',
      pill: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
    },
  }
  if (map[key]) return map[key]
  const label = key ? key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : 'Other'
  return {
    label,
    icon: 'pi-bolt',
    pill: 'bg-surface-500/15 text-surface-300 border border-surface-500/30',
  }
}

// Signed, formatted amount (e.g. "+$100.00" / "-$1,000.00").
const formatSignedAmount = (amount) => {
  const n = parseFloat(amount || 0)
  const sign = n < 0 ? '-' : '+'
  return `${sign}$${Math.abs(n).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

const methodIconBySlug = (slug = '', label = '') => {
  const text = `${slug} ${label}`.toLowerCase()
  if (/bank|wire|transfer|swift/.test(text)) return 'pi-building'
  if (/usdt|tether|trc|erc|bep|crypto|coin|wallet/.test(text)) return 'pi-wallet'
  if (/btc|bitcoin/.test(text)) return 'pi-bitcoin'
  if (/paypal/.test(text)) return 'pi-paypal'
  if (/visa|master|card|stripe/.test(text)) return 'pi-credit-card'
  if (/whish|whis/.test(text)) return 'pi-mobile'
  return 'pi-money-bill'
}

const openProof = (url) => {
  if (!url) return
  proofUrl.value = url
  proofDialog.value = true
}

const refresh = async () => {
  refreshing.value = true
  try {
    await Promise.all([refreshAccountSummary(), refreshFinancialLogs()])
  } catch (e) {
    console.error('Failed to refresh transactions:', e)
  } finally {
    refreshing.value = false
  }
}

onMounted(() => {
  if (!deposits.value.length && !withdrawals.value.length && !financeLogs.value.length) {
    refresh()
  } else if (!financeLogs.value.length) {
    refreshFinancialLogs()
  }
})

// ---------------------------------------------------------------------------
// Design v2 — presentation only. The lists, totals, refresh and the proof
// viewer are the functions above.
// ---------------------------------------------------------------------------
const { t } = useI18n()
const isDesktop = useIsDesktop()

const TABS = ['deposits', 'withdrawals', 'others']
const tabOptions = computed(() => [
  { value: 'deposits', label: t('userTransactions.deposits'), count: deposits.value.length },
  {
    value: 'withdrawals',
    label: t('userTransactions.withdrawals'),
    count: withdrawals.value.length,
  },
  { value: 'others', label: t('userTransactions.others'), count: financeLogs.value.length },
])
// Tabs slide in the direction of travel
const tabTransition = ref('ds-slide-next')
watch(activeTab, (next, prev) => {
  tabTransition.value = TABS.indexOf(next) >= TABS.indexOf(prev) ? 'ds-slide-next' : 'ds-slide-prev'
})

// The open tab's records, grouped by day in the order the API sends them
const rows = computed(() => {
  if (activeTab.value === 'deposits') return deposits.value.map((x) => ({ kind: 'deposit', x }))
  if (activeTab.value === 'withdrawals')
    return withdrawals.value.map((x) => ({ kind: 'withdraw', x }))
  return financeLogs.value.map((x) => ({ kind: 'log', x }))
})
const dayGroups = computed(() => {
  const groups = []
  const byDay = new Map()
  rows.value.forEach((row) => {
    const when = row.x.created_at ? moment(row.x.created_at) : null
    const key = when && when.isValid() ? when.format('YYYY-MM-DD') : ''
    let group = byDay.get(key)
    if (!group) {
      group = { key, label: key ? when.format('D MMMM YYYY') : '—', rows: [] }
      byDay.set(key, group)
      groups.push(group)
    }
    group.rows.push(row)
  })
  return groups
})
const EMPTY_KEYS = {
  deposits: 'userTransactions.noDeposits',
  withdrawals: 'userTransactions.noWithdrawals',
  others: 'userTransactions.noOthers',
}

const money = (value) => parseFloat(value).toLocaleString(undefined, { minimumFractionDigits: 2 })
const totalText = (value) =>
  value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const timeOf = (date) => {
  const when = date ? moment(date) : null
  return when && when.isValid() ? when.format('HH:mm') : ''
}

// Log types the page knows get a translated name; others keep the page's label
const TYPE_KEYS = {
  deposit: 'deposit',
  withdraw: 'withdrawal',
  withdrawal: 'withdrawal',
  ai_invest: 'aiInvest',
  ai_profit: 'aiProfit',
}
const typeLabel = (type) => {
  const key = TYPE_KEYS[(type || '').toLowerCase()]
  return key ? t(`userTransactions.types.${key}`) : typeMeta(type).label
}

const rowTitle = (row) => {
  if (row.kind === 'deposit') return t('user.deposit')
  if (row.kind === 'withdraw') return t('user.withdraw')
  return typeLabel(row.x.type)
}
const rowIcon = (row) => {
  if (row.kind === 'deposit') return 'ph ph-arrow-down'
  if (row.kind === 'withdraw') return 'ph ph-arrow-up'
  return `pi ${typeMeta(row.x.type).icon}`
}
const rowSub = (row) => (row.kind === 'log' ? row.x.plan : row.x.payment_method?.label) || ''
const isIncoming = (row) =>
  row.kind === 'deposit' || (row.kind === 'log' && !(parseFloat(row.x.amount) < 0))
const rowAmount = (row) => {
  if (row.kind === 'deposit') return `+$${money(row.x.amount)}`
  if (row.kind === 'withdraw') return `-$${money(row.x.amount)}`
  return formatSignedAmount(row.x.amount)
}

// Status colours in the same groups the page always used
const statusTone = (status) => {
  const s = (status || '').toLowerCase()
  if (s === 'processed' || s === 'approved' || s === 'completed') return 'ds-pill-up'
  if (s === 'pending') return 'ds-pill-warn'
  if (s === 'rejected' || s === 'failed' || s === 'cancelled') return 'ds-pill-down'
  return ''
}
const STATUS_KEYS = ['approved', 'processed', 'completed', 'rejected', 'failed', 'cancelled']
const statusLabel = (status) => {
  const s = (status || '').toLowerCase()
  if (s === 'pending') return t('common.pending')
  if (STATUS_KEYS.includes(s)) return t(`wallet.status.${s}`)
  return status || ''
}

// Details sheet
const detail = ref(null)
const detailOpen = ref(false)
const showDetail = (row) => {
  detail.value = row
  detailOpen.value = true
}

// Proofs can be PDFs: those get a file tile, not a broken image
const isPdf = (url) => /\.pdf($|[?#])/i.test(String(url || ''))
const fileName = (url) => {
  try {
    return decodeURIComponent(new URL(url, window.location.href).pathname.split('/').pop())
  } catch {
    return String(url || '')
      .split('/')
      .pop()
  }
}
const proofFailed = ref({})
const markProofFailed = (url) => {
  proofFailed.value = { ...proofFailed.value, [url]: true }
}
</script>

<template>
  <div class="tx" :class="{ 'is-desk': isDesktop }">
    <Teleport v-if="!isDesktop" defer to="#ds-topbar-actions">
      <button
        type="button"
        class="ds-icon-btn"
        :aria-label="t('common.refresh')"
        :disabled="refreshing"
        @click="refresh"
      >
        <i class="ph ph-arrow-clockwise" :class="{ 'tx-spin': refreshing }"></i>
      </button>
    </Teleport>

    <header class="tx-head tx-pad">
      <div>
        <h1 v-if="isDesktop" class="ds-h1">{{ t('user.transactions') }}</h1>
        <p class="tx-sub">{{ t('userTransactions.subtitle') }}</p>
      </div>
      <button
        v-if="isDesktop"
        type="button"
        class="ds-btn ds-btn-secondary ds-btn-sm"
        :disabled="refreshing"
        @click="refresh"
      >
        <i class="ph ph-arrow-clockwise" :class="{ 'tx-spin': refreshing }"></i>
        <span class="ds-btn-label">{{ t('common.refresh') }}</span>
      </button>
    </header>

    <!-- Totals -->
    <div class="tx-stats tx-pad">
      <div class="ds-stat">
        <div class="ds-stat-k tx-stat-k">
          <i class="ph ph-arrow-down ds-up"></i>{{ t('userTransactions.deposited') }}
        </div>
        <div class="ds-stat-v">
          <span class="ds-ltr">${{ totalText(totalDeposited) }}</span>
        </div>
        <div class="tx-stat-sub">
          {{ t('userTransactions.records', { count: deposits.length }, deposits.length) }}
        </div>
      </div>
      <div class="ds-stat">
        <div class="ds-stat-k tx-stat-k">
          <i class="ph ph-arrow-up ds-down"></i>{{ t('userTransactions.withdrawn') }}
        </div>
        <div class="ds-stat-v">
          <span class="ds-ltr">${{ totalText(totalWithdrawn) }}</span>
        </div>
        <div class="tx-stat-sub">
          {{ t('userTransactions.records', { count: withdrawals.length }, withdrawals.length) }}
        </div>
      </div>
      <div class="ds-stat">
        <div class="ds-stat-k tx-stat-k">
          <i class="ph ph-clock tx-warn"></i>{{ t('userTransactions.pendingDeposits') }}
        </div>
        <div class="ds-stat-v">
          <span class="ds-ltr">{{ pendingDepositsCount }}</span>
        </div>
      </div>
      <div class="ds-stat">
        <div class="ds-stat-k tx-stat-k">
          <i class="ph ph-clock tx-warn"></i>{{ t('userTransactions.pendingWithdrawals') }}
        </div>
        <div class="ds-stat-v">
          <span class="ds-ltr">{{ pendingWithdrawalsCount }}</span>
        </div>
      </div>
    </div>

    <div class="tx-tabs tx-pad">
      <DsSeg v-model="activeTab" :options="tabOptions" :label="t('user.transactions')" />
    </div>

    <div class="ds-swap-area">
      <Transition :name="tabTransition">
        <section :key="activeTab" class="tx-list">
          <!-- Loading (only while there is nothing to show yet) -->
          <div v-if="refreshing && !rows.length" class="ds-group" aria-hidden="true">
            <div v-for="n in 4" :key="n" class="ds-row">
              <span class="ds-skel" style="width: 32px; height: 32px; border-radius: 10px"></span>
              <span class="ds-row-main">
                <span class="ds-skel" style="display: block; width: 110px; height: 13px"></span>
                <span
                  class="ds-skel"
                  style="display: block; width: 150px; height: 10px; margin-top: 6px"
                ></span>
              </span>
              <span class="ds-skel" style="width: 70px; height: 14px"></span>
            </div>
          </div>

          <div v-else-if="!rows.length" class="ds-group">
            <div class="ds-empty">
              <div class="ds-empty-icon"><i class="ph ph-receipt"></i></div>
              <div class="ds-empty-title">{{ t(EMPTY_KEYS[activeTab]) }}</div>
            </div>
          </div>

          <template v-else>
            <div v-for="group in dayGroups" :key="group.key" class="tx-day">
              <h3 class="ds-group-label">
                <bdi>{{ group.label }}</bdi>
              </h3>
              <div class="ds-group">
                <button
                  v-for="row in group.rows"
                  :key="row.kind + row.x.id"
                  type="button"
                  class="ds-row ds-press-row tx-row"
                  @click="showDetail(row)"
                >
                  <span
                    class="ds-row-icon"
                    :class="{ 'is-accent': isIncoming(row), 'is-danger': row.kind === 'withdraw' }"
                  >
                    <i :class="rowIcon(row)"></i>
                  </span>
                  <span class="ds-row-main">
                    <span class="ds-row-title tx-block">{{ rowTitle(row) }}</span>
                    <span class="ds-row-sub tx-sub-line">
                      <template v-if="rowSub(row)">
                        <bdi class="tx-ellipsis">{{ rowSub(row) }}</bdi>
                        <span aria-hidden="true">·</span>
                      </template>
                      <span class="ds-ltr">{{ timeOf(row.x.created_at) }}</span>
                    </span>
                    <span v-if="row.kind !== 'deposit' && row.x.note" class="tx-note"
                      ><bdi>{{ row.x.note }}</bdi></span
                    >
                  </span>
                  <span class="tx-end">
                    <span class="tx-amount ds-ltr">{{ rowAmount(row) }}</span>
                    <span
                      v-if="row.kind !== 'log' && row.x.status"
                      class="ds-pill ds-pill-sm"
                      :class="statusTone(row.x.status)"
                      >{{ statusLabel(row.x.status) }}</span
                    >
                  </span>
                </button>
              </div>
            </div>
          </template>
        </section>
      </Transition>
    </div>

    <!-- Details -->
    <DsSheet v-model:open="detailOpen" :title="detail ? rowTitle(detail) : ''">
      <div v-if="detail" class="ds-stack-16">
        <div class="tx-big" :class="isIncoming(detail) ? 'ds-up' : ''">
          <span class="ds-ltr">{{ rowAmount(detail) }}</span>
        </div>
        <dl class="ds-card tx-kv">
          <div v-if="detail.kind !== 'log'" class="ds-kv">
            <dt>{{ t('userTransactions.status') }}</dt>
            <dd>
              <span class="ds-pill ds-pill-sm" :class="statusTone(detail.x.status)">{{
                statusLabel(detail.x.status) || '—'
              }}</span>
            </dd>
          </div>
          <div v-else class="ds-kv">
            <dt>{{ t('userTransactions.type') }}</dt>
            <dd>{{ typeLabel(detail.x.type) }}</dd>
          </div>
          <div v-if="detail.kind !== 'log'" class="ds-kv">
            <dt>{{ t('userTransactions.id') }}</dt>
            <dd>
              <span class="ds-ltr">#{{ detail.x.id }}</span>
            </dd>
          </div>
          <div v-if="detail.kind !== 'log'" class="ds-kv">
            <dt>{{ t('userTransactions.paymentMethod') }}</dt>
            <dd class="tx-method">
              <i
                :class="[
                  'pi',
                  methodIconBySlug(detail.x.payment_method?.slug, detail.x.payment_method?.label),
                ]"
              ></i>
              <span>
                <bdi>{{ detail.x.payment_method?.label || '—' }}</bdi>
                <small v-if="detail.x.payment_method?.slug" class="ds-ltr">{{
                  detail.x.payment_method.slug
                }}</small>
              </span>
            </dd>
          </div>
          <template v-if="detail.kind === 'withdraw'">
            <div class="ds-kv">
              <dt>{{ t('userWithdraw.feeLabel') }}</dt>
              <dd>
                <span class="ds-ltr">${{ money(detail.x.fee || 0) }}</span>
              </dd>
            </div>
            <div class="ds-kv">
              <dt>{{ t('userWithdraw.totalDeducted') }}</dt>
              <dd>
                <span class="ds-ltr">${{ money(detail.x.to_deduct || 0) }}</span>
              </dd>
            </div>
          </template>
          <div v-if="detail.kind === 'deposit'" class="ds-kv">
            <dt>{{ t('userDeposit.transactionId') }}</dt>
            <dd class="tx-mono">
              <bdi>{{ detail.x.txn_id || '—' }}</bdi>
            </dd>
          </div>
          <div v-if="detail.kind === 'log'" class="ds-kv">
            <dt>{{ t('userTransactions.plan') }}</dt>
            <dd>
              <bdi>{{ detail.x.plan || '—' }}</bdi>
            </dd>
          </div>
          <div class="ds-kv">
            <dt>{{ t('userTransactions.date') }}</dt>
            <dd>
              <span class="ds-ltr">{{ formatDate(detail.x.created_at) }}</span>
            </dd>
          </div>
          <div v-if="detail.kind === 'deposit'" class="ds-kv">
            <dt>{{ t('userTransactions.proof') }}</dt>
            <dd>
              <button
                v-if="detail.x.proof"
                type="button"
                class="ds-btn ds-btn-secondary ds-btn-sm"
                @click="openProof(detail.x.proof)"
              >
                <i class="ph ph-image"></i>
                <span class="ds-btn-label">{{ t('userTransactions.view') }}</span>
              </button>
              <span v-else>—</span>
            </dd>
          </div>
        </dl>
        <div v-if="detail.kind !== 'deposit' && detail.x.note" class="tx-note-box">
          <span class="tx-note-label">{{ t('userTransactions.note') }}</span>
          <p>
            <bdi>{{ detail.x.note }}</bdi>
          </p>
        </div>
      </div>
    </DsSheet>

    <!-- Payment proof -->
    <DsSheet v-model:open="proofDialog" :title="t('userDeposit.paymentProof')">
      <div v-if="proofUrl" class="tx-proof">
        <div v-if="isPdf(proofUrl)" class="tx-file">
          <i class="ph ph-file-pdf"></i>
          <span dir="auto">{{ fileName(proofUrl) }}</span>
        </div>
        <div v-else-if="proofFailed[proofUrl]" class="tx-file">
          <i class="ph ph-image-broken"></i>
          <span dir="auto">{{ fileName(proofUrl) }}</span>
        </div>
        <img
          v-else
          :src="proofUrl"
          :alt="t('userDeposit.paymentProof')"
          class="tx-proof-img"
          @error="markProofFailed(proofUrl)"
        />
        <a
          :href="proofUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="ds-btn ds-btn-secondary ds-btn-lg ds-btn-block"
        >
          <i class="ph ph-arrow-square-out"></i>
          <span class="ds-btn-label">{{ t('userTransactions.openInNewTab') }}</span>
        </a>
      </div>
    </DsSheet>
  </div>
</template>

<style scoped>
/* ======================== App layout ======================== */
.tx {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-top: 8px;
}
.tx-pad {
  padding-inline: var(--gutter);
}
.tx-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}
.tx-sub {
  font-size: 13px;
  color: var(--text-2);
}
.tx-spin {
  animation: ds-spin 800ms linear infinite;
}

/* Totals */
.tx-stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.tx-stats .ds-stat {
  min-width: 0;
}
.tx-stat-k {
  display: flex;
  align-items: center;
  gap: 6px;
}
.tx-stat-k i {
  font-size: 14px;
}
.tx-warn {
  color: var(--warn, #d08a12);
}
.tx-stats .ds-stat-v {
  font-size: 17px;
}
.tx-stat-sub {
  margin-top: 2px;
  font-size: 11.5px;
  color: var(--text-3);
}

/* Lists */
.tx-list {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding-top: 4px;
}
.tx-row {
  align-items: flex-start;
  padding-block: 12px;
  color: inherit;
}
.tx-row .ds-row-icon {
  margin-top: 2px;
}
.tx-row .ds-row-icon .pi {
  font-size: 15px;
}
.tx-block {
  display: block;
}
.tx-sub-line {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}
.tx-ellipsis {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tx-note {
  display: -webkit-box;
  margin-top: 4px;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  font-size: 12.5px;
  line-height: 1.4;
  color: var(--text-2);
  text-align: start;
}
.tx-end {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 5px;
}
.tx-amount {
  font-size: 14.5px;
  font-weight: 620;
  color: var(--text);
}

/* Details */
.tx-big {
  font-size: 30px;
  font-weight: 650;
  letter-spacing: -0.03em;
  text-align: center;
}
.tx-kv {
  margin: 0;
  padding: 2px 16px;
  box-shadow: none;
}
.tx-method {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}
.tx-method i {
  color: var(--accent-text);
}
.tx-method small {
  display: block;
  font-size: 11.5px;
  font-weight: 400;
  color: var(--text-3);
}
.tx-mono {
  font-family: var(--font-mono, ui-monospace, monospace);
  overflow-wrap: anywhere;
}
.tx-note-box {
  padding: 12px 14px;
  border-radius: var(--r-tile);
  background: var(--fill);
}
.tx-note-label {
  display: block;
  margin-bottom: 4px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-3);
}
.tx-note-box p {
  font-size: 14px;
  line-height: 1.45;
  white-space: pre-line;
  overflow-wrap: anywhere;
}

/* Proof */
.tx-proof {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.tx-proof-img {
  display: block;
  max-width: 100%;
  max-height: 60vh;
  margin: 0 auto;
  border-radius: 14px;
  border: 1px solid var(--line);
  object-fit: contain;
}
.tx-file {
  min-height: 160px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 16px;
  border-radius: 14px;
  background: var(--fill);
  text-align: center;
  font-size: 13px;
  color: var(--text-2);
  overflow-wrap: anywhere;
}
.tx-file i {
  font-size: 40px;
  color: var(--text-3);
}

/* ======================== Website layout ======================== */
.tx.is-desk {
  padding-top: 0;
  gap: 18px;
}
.tx.is-desk .tx-pad {
  padding-inline: 0;
}
.tx.is-desk .tx-sub {
  margin-top: 4px;
  font-size: 14px;
}
.tx.is-desk .tx-stats {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.tx.is-desk .ds-stat {
  padding: 16px 18px;
}
.tx.is-desk .tx-stats .ds-stat-v {
  font-size: 20px;
}
.tx.is-desk .tx-tabs {
  max-width: 460px;
}
.tx.is-desk .ds-group {
  margin-inline: 0;
}
.tx.is-desk .ds-group-label {
  padding-inline: 16px;
}
.tx.is-desk .tx-row {
  padding: 14px 18px;
}
</style>
