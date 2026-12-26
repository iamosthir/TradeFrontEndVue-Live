<script setup>
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useIsDesktop } from '@/composables/useBreakpoint'

const { t } = useI18n()
const search = ref('')

// Example MT4 data – replace with API data later
const mt4Accounts = ref([
  {
    mt4Id: '12345678',
    password: '••••••••',
    accountType: 'Standard',
    currency: 'USD',
    leverage: '1:500',
    server: 'Trading-Live01',
    duration: '3 Months',
    submittedAt: '2024-09-15',
    startedAt: '2024-09-16',
    expiringAt: '2024-12-16',
    status: 'active',
  },
  {
    mt4Id: '87654321',
    password: '••••••••',
    accountType: 'ECN',
    currency: 'EUR',
    leverage: '1:200',
    server: 'Trading-Demo02',
    duration: '1 Month',
    submittedAt: '2024-10-01',
    startedAt: '2024-10-02',
    expiringAt: '2024-11-02',
    status: 'pending',
  },
])

const filteredAccounts = computed(() => {
  if (!search.value) return mt4Accounts.value
  const q = search.value.toLowerCase()
  return mt4Accounts.value.filter((acc) =>
    [acc.mt4Id, acc.accountType, acc.currency, acc.leverage, acc.server, acc.status]
      .filter(Boolean)
      .some((field) => String(field).toLowerCase().includes(q)),
  )
})

const getStatusSeverity = (status) => {
  const map = {
    active: 'success',
    pending: 'warning',
    expired: 'danger',
  }
  return map[status] || 'info'
}

const getStatusLabel = (status) => {
  const map = {
    active: 'Active',
    pending: 'Pending',
    expired: 'Expired',
  }
  return map[status] || status
}

// Placeholder handlers for top buttons & exports
const handleSubscribe = () => {
  console.log('Subscribe clicked')
}

const handleSubmitDetails = () => {
  console.log('Submit MT4 Details clicked')
}

const handleCopy = () => {
  console.log('Copy MT4 list')
}

const handleCSV = () => {
  console.log('Export MT4 list as CSV')
}

const handlePrint = () => {
  console.log('Print MT4 list')
}

const handleManage = (row) => {
  console.log('Manage account:', row)
}

// ---------------------------------------------------------------------------
// Design v2 — presentation only. The sample accounts, search and the button
// handlers are the code above.
// ---------------------------------------------------------------------------
const isDesktop = useIsDesktop()
</script>

<template>
  <div class="st" :class="{ 'is-desk': isDesktop }">
    <h1 v-if="isDesktop" class="ds-h1">{{ t('subTrade.title') }}</h1>
    <h2 v-else class="ds-section-title st-title">{{ t('subTrade.title') }}</h2>

    <!-- Account manager -->
    <section class="ds-card st-hero ds-rise" style="--i: 0" aria-labelledby="st-manager">
      <span class="st-hero-icon" aria-hidden="true"><i class="ph ph-user-gear"></i></span>
      <div class="st-hero-text">
        <h2 id="st-manager" class="st-hero-title">{{ t('subTrade.accountManager') }}</h2>
        <p class="st-lead">{{ t('subTrade.noTime') }}</p>
        <p class="st-desc">{{ t('subTrade.serviceDesc') }}</p>
        <p class="st-small">{{ t('subTrade.termsApply') }}</p>
        <p class="st-small">
          {{ t('subTrade.contactUs') }}
          <bdi class="st-mail">contact@cfotrading.live</bdi>
        </p>
        <div class="st-buttons">
          <button type="button" class="ds-btn ds-btn-primary ds-btn-lg" @click="handleSubscribe">
            <i class="ph ph-sparkle"></i>
            <span class="ds-btn-label">{{ t('subTrade.subscribeNow') }}</span>
          </button>
          <button
            type="button"
            class="ds-btn ds-btn-secondary ds-btn-lg"
            @click="handleSubmitDetails"
          >
            <i class="ph ph-paper-plane-tilt"></i>
            <span class="ds-btn-label">{{ t('subTrade.submitDetails') }}</span>
          </button>
        </div>
      </div>
    </section>

    <!-- MT4 list -->
    <section class="ds-card st-list ds-rise" style="--i: 1" aria-labelledby="st-mt4">
      <div class="st-list-text">
        <h2 id="st-mt4" class="st-list-title">{{ t('subTrade.myMT4List') }}</h2>
        <p class="st-desc">{{ t('subTrade.viewManage') }}</p>
      </div>
      <div class="ds-field st-search">
        <label for="st-search" class="ds-field-label" :class="{ 'ds-sr-only': !isDesktop }">{{
          t('subTrade.search')
        }}</label>
        <div class="ds-input-wrap">
          <i class="ph ph-magnifying-glass"></i>
          <input
            id="st-search"
            v-model="search"
            type="search"
            class="ds-input"
            autocomplete="off"
            :placeholder="t('subTrade.searchAccounts')"
          />
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* ======================== App layout ======================== */
.st {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 8px var(--gutter) 0;
}
.st-title {
  margin: 0;
}
.st-hero {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px;
}
.st-hero-icon {
  width: 46px;
  height: 46px;
  display: grid;
  place-items: center;
  border-radius: 14px;
  background: var(--accent-soft);
  color: var(--accent-text);
  font-size: 24px;
}
.st-hero-title {
  font-size: 21px;
  font-weight: 650;
  letter-spacing: -0.02em;
  line-height: 1.2;
}
.st-lead {
  margin-top: 8px;
  font-size: 15px;
  font-weight: 550;
  color: var(--text);
}
.st-desc {
  margin-top: 6px;
  font-size: 13.5px;
  line-height: 1.55;
  color: var(--text-2);
}
.st-small {
  margin-top: 6px;
  font-size: 12.5px;
  color: var(--text-3);
}
.st-small:first-of-type {
  margin-top: 12px;
}
.st-mail {
  font-weight: 600;
  color: var(--accent-text);
  overflow-wrap: anywhere;
}
.st-buttons {
  display: grid;
  gap: 10px;
  margin-top: 18px;
}
.st-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px;
}
.st-list-title {
  font-size: 17px;
  font-weight: 620;
}
.st-list-text .st-desc {
  margin-top: 4px;
}
.ds-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

/* ======================== Website layout ======================== */
.st.is-desk {
  padding: 0;
  gap: 18px;
}
.st.is-desk .st-hero {
  flex-direction: row;
  align-items: flex-start;
  gap: 20px;
  padding: 26px 28px;
}
.st.is-desk .st-hero-icon {
  flex: none;
  width: 56px;
  height: 56px;
  border-radius: 16px;
  font-size: 28px;
}
.st.is-desk .st-hero-title {
  font-size: 26px;
}
.st.is-desk .st-hero-text {
  max-width: 62ch;
}
.st.is-desk .st-buttons {
  display: flex;
  flex-wrap: wrap;
}
.st.is-desk .st-list {
  flex-direction: row;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  padding: 22px 26px;
}
.st.is-desk .st-search {
  flex: none;
  width: 300px;
}
</style>
