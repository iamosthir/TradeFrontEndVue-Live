<script setup>
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import moment from 'moment'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { useAuthStore } from '@/stores/auth'
import AccountTypeTag from '@/components/common/AccountTypeTag.vue'
import { useActiveOrdersLive } from '@/composables/useActiveOrdersLive'
import { useBonusTotal } from '@/composables/useBonusTotal'
import { useIsDesktop } from '@/composables/useBreakpoint'

const { t } = useI18n()
const tradeDashboard = useTradeDashboardStore()
// Account type (client type an admin assigned) for the header tag
const authStore = useAuthStore()
const { totalActivePL } = useActiveOrdersLive()

// Binance-style balance masking, persisted across sessions
const hideBalances = ref(localStorage.getItem('hideWalletBalances') === '1')
const toggleBalances = () => {
  hideBalances.value = !hideBalances.value
  localStorage.setItem('hideWalletBalances', hideBalances.value ? '1' : '0')
}

// "Balance" = withdrawable (excludes non-withdrawable bonus/loan).
const balance = computed(
  () =>
    parseFloat(
      tradeDashboard.userData.withdrawable_balance ?? tradeDashboard.userData.user_balance,
    ) || 0,
)
// Full account total — drives Equity and margin level.
const totalBalance = computed(() => parseFloat(tradeDashboard.userData.user_balance) || 0)
const usedMargin = computed(() => parseFloat(tradeDashboard.userData.used_margin) || 0)
const freeMargin = computed(() => parseFloat(tradeDashboard.userData.free_margin) || 0)
// Bonus = every admin bonus credit (same figure as Live Trade)
const { bonusTotal } = useBonusTotal()
const closedPL = computed(() => parseFloat(tradeDashboard.userData.closed_pl) || 0)
// Same formulas as the Live Trade stats cards (LiveTradeView.vue) so both
// pages show identical numbers for the same account.
// Equity = balance + excluded ledger entries + active AI principal + unrealised P/L of open
// trades. Realised P/L is already credited to the balance when a trade closes,
// so adding closed_pl here would count every closed trade twice.
const equityAdjustment = computed(() => parseFloat(tradeDashboard.userData.equity_adjustment) || 0)
const equity = computed(
  () => totalBalance.value + equityAdjustment.value + (Number(totalActivePL.value) || 0),
)
const marginLevel = computed(() =>
  usedMargin.value > 0 ? ((totalBalance.value / usedMargin.value) * 100).toFixed(2) + '%' : '-',
)

const formatMoney = (value) => {
  if (hideBalances.value) return '****'
  const num = parseFloat(value) || 0
  return '$' + num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const signedMoney = (value) => {
  if (hideBalances.value) return '****'
  const num = parseFloat(value) || 0
  const formatted = Math.abs(num).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  if (num > 0) return `+$${formatted}`
  if (num < 0) return `-$${formatted}`
  return `$${formatted}`
}

const getPLClass = (pl) => {
  if (hideBalances.value) return 'ds-t-2'
  const plValue = parseFloat(pl)
  if (plValue > 0) return 'ds-up'
  if (plValue < 0) return 'ds-down'
  return 'ds-t-2'
}

// ---------------------------------------------------------------------------
// Design v2 — presentation only. Everything below reads data the store
// already holds (no new requests).
// ---------------------------------------------------------------------------
const isDesktop = useIsDesktop()

// Big balance: cents set smaller, as in the mockup.
const splitCents = (text) => {
  const match = /^(.*?)([.,]\d{2})$/.exec(text)
  return match ? [match[1], match[2]] : [text, '']
}
const balanceParts = computed(() => splitCents(formatMoney(balance.value)))

// Latest deposits and withdrawals, from the account summary loaded at sign-in
// (the same records the Transactions page lists).
const recentTx = computed(() => {
  const summary = tradeDashboard.accountSummary || {}
  const rows = [
    ...(summary.deposits || []).map((x) => ({ ...x, kind: 'deposit' })),
    ...(summary.withdrawals || []).map((x) => ({ ...x, kind: 'withdraw' })),
  ]
  return rows
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, isDesktop.value ? 6 : 3)
})
const txMethod = (x) => x.payment_method?.label || x.payment_mode || ''
const txDate = (date) => (date ? moment(date).format('D MMM YY, HH:mm') : '')
const txAmount = (x) => {
  if (hideBalances.value) return '****'
  return (x.kind === 'deposit' ? '+' : '-') + formatMoney(Math.abs(parseFloat(x.amount) || 0))
}
// Same status groups as the Transactions page.
const statusPill = (status) => {
  const s = (status || '').toLowerCase()
  if (/processed|approved|completed/.test(s)) return 'ds-pill-up'
  if (s === 'pending') return 'ds-pill-warn'
  if (/rejected|failed|cancelled/.test(s)) return 'ds-pill-down'
  return ''
}
const STATUS_KEYS = ['approved', 'processed', 'completed', 'rejected', 'failed', 'cancelled']
const statusLabel = (status) => {
  const s = (status || '').toLowerCase()
  if (s === 'pending') return t('common.pending')
  if (STATUS_KEYS.includes(s)) return t(`wallet.status.${s}`)
  return status || ''
}
</script>

<template>
  <!-- ======================== App layout ======================== -->
  <div v-if="!isDesktop" class="wl">
    <Teleport defer to="#ds-topbar-actions">
      <button
        type="button"
        class="ds-icon-btn"
        :aria-label="t('wallet.toggleBalances')"
        :aria-pressed="hideBalances"
        @click="toggleBalances"
      >
        <i :class="['ph', hideBalances ? 'ph-eye-slash' : 'ph-eye']"></i>
      </button>
    </Teleport>

    <header class="wl-head ds-pad">
      <h1 class="wl-title">{{ t('wallet.title') }}</h1>
      <AccountTypeTag :type="authStore.clientType" />
    </header>

    <!-- Skeleton while dashboard data loads -->
    <template v-if="!tradeDashboard.isInitialized">
      <div class="ds-pad" aria-hidden="true">
        <div class="wl-card">
          <div class="ds-skel" style="width: 100px; height: 12px"></div>
          <div
            class="ds-skel"
            style="width: 190px; height: 36px; margin-top: 12px; border-radius: 12px"
          ></div>
          <div class="ds-skel" style="width: 220px; height: 12px; margin-top: 18px"></div>
        </div>
      </div>
      <div class="ds-pad ds-grid-2 wl-actions" aria-hidden="true">
        <div class="ds-skel wl-skel-btn"></div>
        <div class="ds-skel wl-skel-btn"></div>
      </div>
      <section class="ds-section" aria-hidden="true">
        <div class="ds-skel wl-skel-label"></div>
        <div class="ds-group wl-kvs">
          <div v-for="n in 5" :key="n" class="ds-kv">
            <span class="ds-skel" style="width: 96px; height: 12px"></span>
            <span class="ds-skel" style="width: 64px; height: 12px"></span>
          </div>
        </div>
      </section>
    </template>

    <template v-else>
      <!-- Total balance -->
      <div class="ds-pad">
        <section class="wl-card ds-rise" style="--i: 0">
          <div class="wl-k">{{ t('wallet.totalBalance') }}</div>
          <div class="wl-v">
            <Transition name="ds-money-swap">
              <span :key="hideBalances" class="ds-money" :class="{ 'is-masked': hideBalances }"
                >{{ balanceParts[0]
                }}<span v-if="balanceParts[1]" class="ds-cents">{{ balanceParts[1] }}</span></span
              >
            </Transition>
          </div>
          <div class="wl-meta">
            <div>
              <span class="wl-mk">{{ t('trade.equity') }}</span>
              <span class="ds-money">{{ formatMoney(equity) }}</span>
            </div>
            <div>
              <span class="wl-mk">{{ t('trade.activePL') }}</span>
              <span class="ds-ltr" :class="getPLClass(totalActivePL)">{{
                signedMoney(totalActivePL)
              }}</span>
            </div>
          </div>
        </section>
      </div>

      <!-- Deposit / withdraw -->
      <div class="ds-pad ds-grid-2 wl-actions ds-rise" style="--i: 1">
        <RouterLink :to="{ name: 'user.deposit' }" class="ds-btn ds-btn-primary ds-btn-lg ds-press">
          <i class="ph ph-arrow-down"></i>
          <span class="ds-btn-label">{{ t('user.deposit') }}</span>
        </RouterLink>
        <RouterLink
          :to="{ name: 'user.withdraw' }"
          class="ds-btn ds-btn-secondary ds-btn-lg ds-press"
        >
          <i class="ph ph-arrow-up"></i>
          <span class="ds-btn-label">{{ t('user.withdraw') }}</span>
        </RouterLink>
      </div>

      <!-- Account overview -->
      <section class="ds-section ds-rise" style="--i: 2">
        <h2 class="ds-group-label">{{ t('wallet.overview') }}</h2>
        <dl class="ds-group wl-kvs">
          <div class="ds-kv">
            <dt>{{ t('trade.balance') }}</dt>
            <dd class="ds-money">{{ formatMoney(balance) }}</dd>
          </div>
          <div class="ds-kv">
            <dt>{{ t('trade.bonus') }}</dt>
            <dd class="ds-money">{{ formatMoney(bonusTotal) }}</dd>
          </div>
          <div class="ds-kv">
            <dt>{{ t('trade.equity') }}</dt>
            <dd class="ds-money">{{ formatMoney(equity) }}</dd>
          </div>
          <div class="ds-kv">
            <dt>{{ t('trade.freeMargin') }}</dt>
            <dd class="ds-money">{{ formatMoney(freeMargin) }}</dd>
          </div>
          <div class="ds-kv">
            <dt>{{ t('trade.usedMargin') }}</dt>
            <dd class="ds-money">{{ formatMoney(usedMargin) }}</dd>
          </div>
          <div class="ds-kv">
            <dt>{{ t('trade.marginLevel') }}</dt>
            <dd class="ds-ltr">{{ hideBalances ? '****' : marginLevel }}</dd>
          </div>
        </dl>
        <dl class="ds-group wl-kvs wl-kvs-next">
          <div class="ds-kv">
            <dt>{{ t('trade.activePL') }}</dt>
            <dd class="ds-ltr" :class="getPLClass(totalActivePL)">
              {{ signedMoney(totalActivePL) }}
            </dd>
          </div>
          <div class="ds-kv">
            <dt>{{ t('trade.closedPL') }}</dt>
            <dd class="ds-ltr" :class="getPLClass(closedPL)">{{ signedMoney(closedPL) }}</dd>
          </div>
        </dl>
      </section>

      <!-- Recent transactions -->
      <section class="ds-section ds-rise" style="--i: 3">
        <div class="ds-section-head">
          <h2 class="ds-section-title">{{ t('user.transactions') }}</h2>
          <RouterLink :to="{ name: 'user.transactions' }" class="ds-link-btn"
            >{{ t('home.more') }}<i class="ph ph-caret-right ds-flip-rtl"></i
          ></RouterLink>
        </div>
        <div v-if="recentTx.length" class="ds-group">
          <RouterLink
            v-for="x in recentTx"
            :key="x.kind + x.id"
            :to="{ name: 'user.transactions' }"
            class="ds-row ds-press-row"
          >
            <span class="ds-row-icon" :class="{ 'is-accent': x.kind === 'deposit' }">
              <i :class="['ph', x.kind === 'deposit' ? 'ph-arrow-down' : 'ph-arrow-up']"></i>
            </span>
            <span class="ds-row-main">
              <span class="ds-row-title wl-block">{{
                x.kind === 'deposit' ? t('user.deposit') : t('user.withdraw')
              }}</span>
              <span class="ds-row-sub wl-sub">
                <template v-if="txMethod(x)">
                  <span class="wl-method" dir="auto">{{ txMethod(x) }}</span>
                  <span aria-hidden="true">·</span>
                </template>
                <span class="wl-date ds-ltr">{{ txDate(x.created_at) }}</span>
              </span>
            </span>
            <span class="wl-tx-end">
              <span class="wl-tx-amt ds-ltr">{{ txAmount(x) }}</span>
              <span v-if="x.status" class="ds-pill ds-pill-sm" :class="statusPill(x.status)">{{
                statusLabel(x.status)
              }}</span>
            </span>
          </RouterLink>
        </div>
        <div v-else class="ds-group">
          <div class="ds-empty">
            <div class="ds-empty-icon"><i class="ph ph-receipt"></i></div>
            <div class="ds-empty-title">{{ t('wallet.noTransactions') }}</div>
          </div>
        </div>
      </section>
    </template>
  </div>

  <!-- ======================== Website layout ======================== -->
  <div v-else class="ds-page">
    <header class="ds-page-head">
      <h1 class="ds-h1">{{ t('wallet.title') }}</h1>
      <div class="ds-page-actions">
        <AccountTypeTag :type="authStore.clientType" />
        <button
          type="button"
          class="ds-btn ds-btn-secondary ds-btn-sm"
          :aria-pressed="hideBalances"
          @click="toggleBalances"
        >
          <i :class="['ph', hideBalances ? 'ph-eye-slash' : 'ph-eye']"></i>
          <span class="ds-btn-label">{{ t('wallet.toggleBalances') }}</span>
        </button>
      </div>
    </header>

    <div class="ds-cols">
      <div class="ds-span-7 ds-col">
        <!-- Total balance -->
        <section class="wl-card is-desk">
          <template v-if="!tradeDashboard.isInitialized">
            <div class="ds-skel" style="width: 120px; height: 12px"></div>
            <div
              class="ds-skel"
              style="width: 240px; height: 44px; margin-top: 14px; border-radius: 12px"
            ></div>
            <div class="ds-skel" style="width: 320px; height: 12px; margin-top: 22px"></div>
          </template>
          <template v-else>
            <div class="wl-k">{{ t('wallet.totalBalance') }}</div>
            <div class="wl-v">
              <Transition name="ds-money-swap">
                <span :key="hideBalances" class="ds-money" :class="{ 'is-masked': hideBalances }"
                  >{{ balanceParts[0]
                  }}<span v-if="balanceParts[1]" class="ds-cents">{{ balanceParts[1] }}</span></span
                >
              </Transition>
            </div>
            <div class="wl-meta">
              <div>
                <span class="wl-mk">{{ t('trade.equity') }}</span>
                <span class="ds-money">{{ formatMoney(equity) }}</span>
              </div>
              <div>
                <span class="wl-mk">{{ t('trade.activePL') }}</span>
                <span class="ds-ltr" :class="getPLClass(totalActivePL)">{{
                  signedMoney(totalActivePL)
                }}</span>
              </div>
              <div>
                <span class="wl-mk">{{ t('trade.freeMargin') }}</span>
                <span class="ds-money">{{ formatMoney(freeMargin) }}</span>
              </div>
            </div>
          </template>
          <div class="wl-desk-actions">
            <RouterLink :to="{ name: 'user.deposit' }" class="ds-btn ds-btn-primary">
              <i class="ph ph-arrow-down"></i>
              <span class="ds-btn-label">{{ t('userDeposit.depositNow') }}</span>
            </RouterLink>
            <RouterLink :to="{ name: 'user.withdraw' }" class="ds-btn ds-btn-secondary">
              <i class="ph ph-arrow-up"></i>
              <span class="ds-btn-label">{{ t('wallet.withdrawFunds') }}</span>
            </RouterLink>
          </div>
        </section>

        <!-- Account overview -->
        <section class="ds-card ds-panel">
          <div class="ds-panel-head">
            <h2 class="ds-h2">{{ t('wallet.overview') }}</h2>
          </div>
          <div v-if="!tradeDashboard.isInitialized" class="wl-kv-grid" aria-hidden="true">
            <div v-for="n in 8" :key="n" class="ds-kv">
              <span class="ds-skel" style="width: 96px; height: 12px"></span>
              <span class="ds-skel" style="width: 64px; height: 12px"></span>
            </div>
          </div>
          <dl v-else class="wl-kv-grid">
            <div class="ds-kv">
              <dt>{{ t('trade.balance') }}</dt>
              <dd class="ds-money">{{ formatMoney(balance) }}</dd>
            </div>
            <div class="ds-kv">
              <dt>{{ t('trade.bonus') }}</dt>
              <dd class="ds-money">{{ formatMoney(bonusTotal) }}</dd>
            </div>
            <div class="ds-kv">
              <dt>{{ t('trade.equity') }}</dt>
              <dd class="ds-money">{{ formatMoney(equity) }}</dd>
            </div>
            <div class="ds-kv">
              <dt>{{ t('trade.freeMargin') }}</dt>
              <dd class="ds-money">{{ formatMoney(freeMargin) }}</dd>
            </div>
            <div class="ds-kv">
              <dt>{{ t('trade.usedMargin') }}</dt>
              <dd class="ds-money">{{ formatMoney(usedMargin) }}</dd>
            </div>
            <div class="ds-kv">
              <dt>{{ t('trade.marginLevel') }}</dt>
              <dd class="ds-ltr">{{ hideBalances ? '****' : marginLevel }}</dd>
            </div>
            <div class="ds-kv">
              <dt>{{ t('trade.activePL') }}</dt>
              <dd class="ds-ltr" :class="getPLClass(totalActivePL)">
                {{ signedMoney(totalActivePL) }}
              </dd>
            </div>
            <div class="ds-kv">
              <dt>{{ t('trade.closedPL') }}</dt>
              <dd class="ds-ltr" :class="getPLClass(closedPL)">{{ signedMoney(closedPL) }}</dd>
            </div>
          </dl>
        </section>
      </div>

      <!-- Recent transactions -->
      <section class="ds-card ds-panel ds-span-5">
        <div class="ds-panel-head">
          <h2 class="ds-h2">{{ t('user.transactions') }}</h2>
          <RouterLink :to="{ name: 'user.transactions' }" class="ds-link-btn"
            >{{ t('home.more') }}<i class="ph ph-caret-right ds-flip-rtl"></i
          ></RouterLink>
        </div>
        <div v-if="!tradeDashboard.isInitialized" class="ds-list" aria-hidden="true">
          <div v-for="n in 4" :key="n" class="ds-list-row">
            <span class="ds-skel" style="width: 32px; height: 32px; border-radius: 10px"></span>
            <span class="ds-list-main">
              <span class="ds-skel" style="width: 90px; height: 12px"></span>
              <span class="ds-skel" style="width: 140px; height: 10px; margin-top: 6px"></span>
            </span>
            <span class="ds-skel" style="width: 70px; height: 12px"></span>
          </div>
        </div>
        <div v-else-if="recentTx.length" class="ds-list">
          <RouterLink
            v-for="x in recentTx"
            :key="x.kind + x.id"
            :to="{ name: 'user.transactions' }"
            class="ds-list-row"
          >
            <span class="ds-row-icon" :class="{ 'is-accent': x.kind === 'deposit' }">
              <i :class="['ph', x.kind === 'deposit' ? 'ph-arrow-down' : 'ph-arrow-up']"></i>
            </span>
            <span class="ds-list-main">
              <b>{{ x.kind === 'deposit' ? t('user.deposit') : t('user.withdraw') }}</b>
              <small class="wl-sub">
                <template v-if="txMethod(x)">
                  <span class="wl-method" dir="auto">{{ txMethod(x) }}</span>
                  <span aria-hidden="true">·</span>
                </template>
                <span class="wl-date ds-ltr">{{ txDate(x.created_at) }}</span>
              </small>
            </span>
            <span class="ds-list-end">
              <b class="ds-ltr">{{ txAmount(x) }}</b>
              <span v-if="x.status" class="ds-pill ds-pill-sm" :class="statusPill(x.status)">{{
                statusLabel(x.status)
              }}</span>
            </span>
          </RouterLink>
        </div>
        <div v-else class="ds-empty">
          <div class="ds-empty-icon"><i class="ph ph-receipt"></i></div>
          <div class="ds-empty-title">{{ t('wallet.noTransactions') }}</div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
/* ======================== App layout ======================== */
.wl {
  padding-bottom: 16px;
}
@media (min-width: 768px) {
  .wl {
    max-width: 720px;
    margin: 0 auto;
  }
}
.wl-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  padding-top: 4px;
  margin-bottom: 14px;
}
.wl-title {
  font-size: 32px;
  line-height: 1.1;
  font-weight: 650;
  letter-spacing: -0.028em;
}

/* Balance card (mockup: wallet-card) */
.wl-card {
  position: relative;
  overflow: hidden;
  padding: 20px;
  border-radius: var(--r-card);
  background:
    radial-gradient(120% 90% at 100% 0%, var(--accent-soft), transparent 62%), var(--bg-raised);
  border: 1px solid var(--line);
  box-shadow: var(--shadow-card);
}
[dir='rtl'] .wl-card {
  background:
    radial-gradient(120% 90% at 0% 0%, var(--accent-soft), transparent 62%), var(--bg-raised);
}
html:not(.dark) .wl-card {
  border-color: rgb(16 20 28 / 0.05);
}
.wl-k {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--text-2);
}
.wl-v {
  position: relative;
  margin-top: 4px;
  font-size: 38px;
  font-weight: 650;
  letter-spacing: -0.035em;
  line-height: 1.1;
}
.wl-v .ds-cents {
  font-size: 0.6em;
  letter-spacing: -0.02em;
}
.wl-meta {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid var(--line);
}
.wl-meta > div {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  font-size: 15px;
  font-weight: 600;
}
.wl-mk {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-3);
}
.wl-actions {
  margin-top: 14px;
}
.wl-skel-btn {
  height: 52px;
  border-radius: var(--r-pill);
}
.wl-skel-label {
  width: 120px;
  height: 12px;
  margin: 0 calc(var(--gutter) + 16px) 10px;
}

/* Key/value groups */
.wl-kvs {
  margin-block: 0;
  padding: 4px 16px;
}
.wl-kvs-next {
  margin-top: 12px;
}

/* Transaction rows: the method shortens if needed, the date never breaks */
.wl-block {
  display: block;
}
.wl-sub {
  display: flex;
  align-items: baseline;
  gap: 4px;
  min-width: 0;
}
.wl-method {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.wl-date {
  flex: none;
  white-space: nowrap;
}
.wl-tx-end {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}
.wl-tx-amt {
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
}

/* ======================== Website layout ======================== */
.wl-card.is-desk {
  padding: 26px 28px;
  background:
    radial-gradient(120% 130% at 100% 0%, var(--accent-soft), transparent 58%), var(--bg-raised);
}
[dir='rtl'] .wl-card.is-desk {
  background:
    radial-gradient(120% 130% at 0% 0%, var(--accent-soft), transparent 58%), var(--bg-raised);
}
.wl-card.is-desk .wl-v {
  font-size: 48px;
}
.wl-card.is-desk .wl-meta {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.wl-desk-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 24px;
}

/* Overview: two columns of key/value rows, lines between rows */
.wl-kv-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 32px;
  margin: 0;
}
.wl-kv-grid .ds-kv {
  border-top: 0;
}
.wl-kv-grid .ds-kv:nth-child(n + 3) {
  border-top: 1px solid var(--line);
}
</style>
