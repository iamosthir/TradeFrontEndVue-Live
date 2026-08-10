<script setup>
import { ref, computed, onMounted } from 'vue'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { refreshAccountSummary, refreshFinancialLogs } from '@/utils/initiateTradeDashboard'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import moment from 'moment'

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

const statusPill = (status) => {
  const s = (status || '').toLowerCase()
  if (s === 'processed' || s === 'approved' || s === 'completed') {
    return 'bg-green-500/15 text-green-300 border border-green-500/30'
  }
  if (s === 'pending') return 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
  if (s === 'rejected' || s === 'failed' || s === 'cancelled') {
    return 'bg-red-500/15 text-red-300 border border-red-500/30'
  }
  return 'bg-surface-500/15 text-surface-300 border border-surface-500/30'
}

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
</script>

<template>
  <div class="w-full">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8">
      <div>
        <h1 class="text-3xl font-bold text-white">Transactions</h1>
        <p class="text-sm text-surface-400 mt-1">
          Your deposit, withdrawal and account activity history
        </p>
      </div>
      <Button
        icon="pi pi-refresh"
        label="Refresh"
        :loading="refreshing"
        @click="refresh"
        class="p-button-outlined text-surface-300 border-surface-600"
      />
    </div>

    <!-- Stats -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      <div
        class="p-4 rounded-2xl border border-surface-700 bg-gradient-to-br from-green-600/15 to-emerald-600/5"
      >
        <div class="flex items-center gap-2 text-xs text-surface-400 uppercase tracking-wide">
          <i class="pi pi-arrow-down text-green-400"></i> Deposited
        </div>
        <p class="mt-2 text-xl sm:text-2xl font-bold text-white">
          ${{
            totalDeposited.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })
          }}
        </p>
        <p class="text-[11px] text-surface-500 mt-1">
          {{ deposits.length }} record{{ deposits.length === 1 ? '' : 's' }}
        </p>
      </div>

      <div
        class="p-4 rounded-2xl border border-surface-700 bg-gradient-to-br from-red-600/15 to-rose-600/5"
      >
        <div class="flex items-center gap-2 text-xs text-surface-400 uppercase tracking-wide">
          <i class="pi pi-arrow-up text-red-400"></i> Withdrawn
        </div>
        <p class="mt-2 text-xl sm:text-2xl font-bold text-white">
          ${{
            totalWithdrawn.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })
          }}
        </p>
        <p class="text-[11px] text-surface-500 mt-1">
          {{ withdrawals.length }} record{{ withdrawals.length === 1 ? '' : 's' }}
        </p>
      </div>

      <div
        class="p-4 rounded-2xl border border-surface-700 bg-gradient-to-br from-amber-600/15 to-yellow-600/5"
      >
        <div class="flex items-center gap-2 text-xs text-surface-400 uppercase tracking-wide">
          <i class="pi pi-clock text-amber-400"></i> Pending Deposits
        </div>
        <p class="mt-2 text-xl sm:text-2xl font-bold text-white">{{ pendingDepositsCount }}</p>
      </div>

      <div
        class="p-4 rounded-2xl border border-surface-700 bg-gradient-to-br from-amber-600/15 to-yellow-600/5"
      >
        <div class="flex items-center gap-2 text-xs text-surface-400 uppercase tracking-wide">
          <i class="pi pi-clock text-amber-400"></i> Pending Withdrawals
        </div>
        <p class="mt-2 text-xl sm:text-2xl font-bold text-white">{{ pendingWithdrawalsCount }}</p>
      </div>
    </div>

    <!-- Tabs -->
    <div
      class="rounded-2xl border border-surface-700 bg-surface-800/50 p-1.5 sm:p-2 mb-6 flex w-full gap-1 sm:w-auto sm:inline-flex sm:gap-0"
    >
      <button
        type="button"
        @click="activeTab = 'deposits'"
        class="flex-1 sm:flex-none min-w-0 px-2 sm:px-4 py-2 rounded-xl text-xs sm:text-base font-medium transition-all flex items-center justify-center gap-1 sm:gap-2"
        :class="
          activeTab === 'deposits'
            ? 'bg-gradient-to-r from-primary-600 to-primary-600 text-on-primary shadow'
            : 'text-surface-400 hover:text-white hover:bg-surface-700/50'
        "
      >
        <i class="pi pi-arrow-down hidden sm:inline-block"></i>
        <span class="truncate">Deposits</span>
        <span
          class="shrink-0 text-[10px] sm:text-[11px] px-1.5 sm:px-2 py-0.5 rounded-full bg-black/20"
          >{{ deposits.length }}</span
        >
      </button>
      <button
        type="button"
        @click="activeTab = 'withdrawals'"
        class="flex-1 sm:flex-none min-w-0 px-2 sm:px-4 py-2 rounded-xl text-xs sm:text-base font-medium transition-all flex items-center justify-center gap-1 sm:gap-2"
        :class="
          activeTab === 'withdrawals'
            ? 'bg-gradient-to-r from-primary-600 to-primary-600 text-on-primary shadow'
            : 'text-surface-400 hover:text-white hover:bg-surface-700/50'
        "
      >
        <i class="pi pi-arrow-up hidden sm:inline-block"></i>
        <span class="truncate">Withdrawals</span>
        <span
          class="shrink-0 text-[10px] sm:text-[11px] px-1.5 sm:px-2 py-0.5 rounded-full bg-black/20"
          >{{ withdrawals.length }}</span
        >
      </button>
      <button
        type="button"
        @click="activeTab = 'others'"
        class="flex-1 sm:flex-none min-w-0 px-2 sm:px-4 py-2 rounded-xl text-xs sm:text-base font-medium transition-all flex items-center justify-center gap-1 sm:gap-2"
        :class="
          activeTab === 'others'
            ? 'bg-gradient-to-r from-primary-600 to-primary-600 text-on-primary shadow'
            : 'text-surface-400 hover:text-white hover:bg-surface-700/50'
        "
      >
        <i class="pi pi-list hidden sm:inline-block"></i>
        <span class="truncate">Others</span>
        <span
          class="shrink-0 text-[10px] sm:text-[11px] px-1.5 sm:px-2 py-0.5 rounded-full bg-black/20"
          >{{ financeLogs.length }}</span
        >
      </button>
    </div>

    <!-- DEPOSITS -->
    <section v-if="activeTab === 'deposits'">
      <div
        v-if="deposits.length === 0"
        class="p-10 rounded-2xl border border-surface-700 bg-surface-800/40 text-center"
      >
        <i class="pi pi-inbox text-4xl text-surface-500"></i>
        <p class="text-surface-400 mt-3">No deposit records yet.</p>
      </div>

      <div v-else class="space-y-3">
        <!-- Desktop header -->
        <div
          class="hidden lg:grid grid-cols-12 gap-4 px-5 py-3 text-xs uppercase tracking-wider text-surface-400 border-b border-surface-700"
        >
          <div class="col-span-3">Method</div>
          <div class="col-span-2">Amount</div>
          <div class="col-span-2">Status</div>
          <div class="col-span-2">Date</div>
          <div class="col-span-2">Txn ID</div>
          <div class="col-span-1 text-end">Proof</div>
        </div>

        <div
          v-for="d in deposits"
          :key="d.id"
          class="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 p-4 lg:px-5 lg:py-4 rounded-xl border border-surface-700 bg-surface-800/50 hover:bg-surface-800 transition-colors"
        >
          <!-- Method -->
          <div class="lg:col-span-3 flex items-center gap-3">
            <div
              class="w-10 h-10 rounded-lg bg-surface-900 ring-1 ring-surface-700 flex items-center justify-center shrink-0"
            >
              <i
                :class="[
                  'pi',
                  methodIconBySlug(d.payment_method?.slug, d.payment_method?.label),
                  'text-primary-400',
                ]"
              ></i>
            </div>
            <div class="min-w-0">
              <div class="text-white font-medium truncate">
                {{ d.payment_method?.label || 'Payment' }}
              </div>
              <div class="text-[11px] text-surface-400 uppercase tracking-wider">
                {{ d.payment_method?.slug || '—' }}
              </div>
            </div>
          </div>

          <!-- Amount -->
          <div class="lg:col-span-2 flex lg:block items-center justify-between">
            <span class="lg:hidden text-xs text-surface-400">Amount</span>
            <span class="text-lg font-bold text-green-400">
              +${{ parseFloat(d.amount).toLocaleString(undefined, { minimumFractionDigits: 2 }) }}
            </span>
          </div>

          <!-- Status -->
          <div class="lg:col-span-2 flex lg:block items-center justify-between">
            <span class="lg:hidden text-xs text-surface-400">Status</span>
            <span
              class="text-xs font-semibold py-1 px-3 rounded-full inline-block"
              :class="statusPill(d.status)"
            >
              {{ d.status }}
            </span>
          </div>

          <!-- Date -->
          <div class="lg:col-span-2 flex lg:block items-center justify-between">
            <span class="lg:hidden text-xs text-surface-400">Date</span>
            <span class="text-sm text-surface-300">{{ formatDate(d.created_at) }}</span>
          </div>

          <!-- Txn ID -->
          <div class="lg:col-span-2 flex lg:block items-center justify-between">
            <span class="lg:hidden text-xs text-surface-400">Txn ID</span>
            <span class="text-sm font-mono text-surface-300 truncate" :title="d.txn_id">
              {{ d.txn_id || '—' }}
            </span>
          </div>

          <!-- Proof -->
          <div class="lg:col-span-1 flex items-center lg:justify-end gap-2">
            <button
              v-if="d.proof"
              type="button"
              @click="openProof(d.proof)"
              class="px-3 py-1.5 rounded-md bg-primary-500/15 hover:bg-primary-500/25 border border-primary-500/40 text-primary-300 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <i class="pi pi-image text-[10px]"></i> View
            </button>
            <span v-else class="text-xs text-surface-500">—</span>
          </div>
        </div>
      </div>
    </section>

    <!-- WITHDRAWALS -->
    <section v-else-if="activeTab === 'withdrawals'">
      <div
        v-if="withdrawals.length === 0"
        class="p-10 rounded-2xl border border-surface-700 bg-surface-800/40 text-center"
      >
        <i class="pi pi-inbox text-4xl text-surface-500"></i>
        <p class="text-surface-400 mt-3">No withdrawal records yet.</p>
      </div>

      <div v-else class="space-y-3">
        <!-- Desktop header -->
        <div
          class="hidden lg:grid grid-cols-12 gap-4 px-5 py-3 text-xs uppercase tracking-wider text-surface-400 border-b border-surface-700"
        >
          <div class="col-span-3">Method</div>
          <div class="col-span-2">Amount</div>
          <div class="col-span-1">Fee</div>
          <div class="col-span-2">Total Deducted</div>
          <div class="col-span-2">Status</div>
          <div class="col-span-2">Date</div>
        </div>

        <div
          v-for="w in withdrawals"
          :key="w.id"
          class="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 p-4 lg:px-5 lg:py-4 rounded-xl border border-surface-700 bg-surface-800/50 hover:bg-surface-800 transition-colors"
        >
          <!-- Method -->
          <div class="lg:col-span-3 flex items-center gap-3">
            <div
              class="w-10 h-10 rounded-lg bg-surface-900 ring-1 ring-surface-700 flex items-center justify-center shrink-0"
            >
              <i
                :class="[
                  'pi',
                  methodIconBySlug(w.payment_method?.slug, w.payment_method?.label),
                  'text-primary-400',
                ]"
              ></i>
            </div>
            <div class="min-w-0">
              <div class="text-white font-medium truncate">
                {{ w.payment_method?.label || 'Payment' }}
              </div>
              <div class="text-[11px] text-surface-400 uppercase tracking-wider">
                {{ w.payment_method?.slug || '—' }}
              </div>
            </div>
          </div>

          <!-- Amount -->
          <div class="lg:col-span-2 flex lg:block items-center justify-between">
            <span class="lg:hidden text-xs text-surface-400">Amount</span>
            <span class="text-lg font-bold text-red-400">
              -${{ parseFloat(w.amount).toLocaleString(undefined, { minimumFractionDigits: 2 }) }}
            </span>
          </div>

          <!-- Fee -->
          <div class="lg:col-span-1 flex lg:block items-center justify-between">
            <span class="lg:hidden text-xs text-surface-400">Fee</span>
            <span class="text-sm text-orange-300">
              ${{ parseFloat(w.fee || 0).toLocaleString(undefined, { minimumFractionDigits: 2 }) }}
            </span>
          </div>

          <!-- Total Deducted -->
          <div class="lg:col-span-2 flex lg:block items-center justify-between">
            <span class="lg:hidden text-xs text-surface-400">Total Deducted</span>
            <span class="text-sm font-semibold text-white">
              ${{
                parseFloat(w.to_deduct || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })
              }}
            </span>
          </div>

          <!-- Status -->
          <div class="lg:col-span-2 flex lg:block items-center justify-between">
            <span class="lg:hidden text-xs text-surface-400">Status</span>
            <span
              class="text-xs font-semibold py-1 px-3 rounded-full inline-block"
              :class="statusPill(w.status)"
            >
              {{ w.status }}
            </span>
          </div>

          <!-- Date -->
          <div class="lg:col-span-2 flex lg:block items-center justify-between">
            <span class="lg:hidden text-xs text-surface-400">Date</span>
            <span class="text-sm text-surface-300">{{ formatDate(w.created_at) }}</span>
          </div>

          <!-- Note (if any) -->
          <div
            v-if="w.note"
            class="lg:col-span-12 mt-2 px-3 py-2 rounded-lg bg-surface-900/60 border border-surface-700 text-xs text-surface-300"
          >
            <span class="text-surface-500 uppercase tracking-wider mr-2">Note:</span>{{ w.note }}
          </div>
        </div>
      </div>
    </section>

    <!-- OTHERS (all finance logs) -->
    <section v-else-if="activeTab === 'others'">
      <div
        v-if="financeLogs.length === 0"
        class="p-10 rounded-2xl border border-surface-700 bg-surface-800/40 text-center"
      >
        <i class="pi pi-inbox text-4xl text-surface-500"></i>
        <p class="text-surface-400 mt-3">No account activity yet.</p>
      </div>

      <div v-else class="space-y-3">
        <!-- Desktop header -->
        <div
          class="hidden lg:grid grid-cols-12 gap-4 px-5 py-3 text-xs uppercase tracking-wider text-surface-400 border-b border-surface-700"
        >
          <div class="col-span-3">Type</div>
          <div class="col-span-3">Plan</div>
          <div class="col-span-2">Amount</div>
          <div class="col-span-2">Date</div>
          <div class="col-span-2">Note</div>
        </div>

        <div
          v-for="log in financeLogs"
          :key="log.id"
          class="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 p-4 lg:px-5 lg:py-4 rounded-xl border border-surface-700 bg-surface-800/50 hover:bg-surface-800 transition-colors"
        >
          <!-- Type -->
          <div class="lg:col-span-3 flex items-center gap-3">
            <div
              class="w-10 h-10 rounded-lg bg-surface-900 ring-1 ring-surface-700 flex items-center justify-center shrink-0"
            >
              <i :class="['pi', typeMeta(log.type).icon, 'text-primary-400']"></i>
            </div>
            <span
              class="text-xs font-semibold py-1 px-3 rounded-full inline-block"
              :class="typeMeta(log.type).pill"
            >
              {{ typeMeta(log.type).label }}
            </span>
          </div>

          <!-- Plan -->
          <div class="lg:col-span-3 flex lg:block items-center justify-between">
            <span class="lg:hidden text-xs text-surface-400">Plan</span>
            <span class="text-sm text-white font-medium truncate" :title="log.plan">
              {{ log.plan || '—' }}
            </span>
          </div>

          <!-- Amount -->
          <div class="lg:col-span-2 flex lg:block items-center justify-between">
            <span class="lg:hidden text-xs text-surface-400">Amount</span>
            <span
              class="text-lg font-bold"
              :class="parseFloat(log.amount) < 0 ? 'text-red-400' : 'text-green-400'"
            >
              {{ formatSignedAmount(log.amount) }}
            </span>
          </div>

          <!-- Date -->
          <div class="lg:col-span-2 flex lg:block items-center justify-between">
            <span class="lg:hidden text-xs text-surface-400">Date</span>
            <span class="text-sm text-surface-300">{{ formatDate(log.created_at) }}</span>
          </div>

          <!-- Note -->
          <div class="lg:col-span-2 flex lg:block items-center justify-between">
            <span class="lg:hidden text-xs text-surface-400">Note</span>
            <span class="text-sm text-surface-300 truncate" :title="log.note">
              {{ log.note || '—' }}
            </span>
          </div>
        </div>
      </div>
    </section>

    <!-- Proof Dialog -->
    <Dialog
      v-model:visible="proofDialog"
      modal
      :draggable="false"
      header="Payment Proof"
      :style="{ width: '90vw', maxWidth: '40rem' }"
      :pt="{
        root: { class: 'bg-surface-900' },
        header: { class: 'bg-surface-900 text-white border-b border-surface-700' },
        content: { class: 'bg-surface-900 text-white' },
      }"
    >
      <div v-if="proofUrl" class="text-center">
        <img
          :src="proofUrl"
          alt="Payment proof"
          class="max-h-[70vh] w-auto mx-auto rounded-lg border border-surface-700"
        />
        <a
          :href="proofUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1.5 text-xs text-primary-300 hover:text-primary-200 mt-3"
        >
          <i class="pi pi-external-link"></i> Open in new tab
        </a>
      </div>
    </Dialog>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #4b5563;
  border-radius: 3px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #6b7280;
}
</style>
