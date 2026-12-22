<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useI18n } from 'vue-i18n'
import moment from 'moment'
import CountryCodes from '@/data/CountryCodes.json'
import { useIsDesktop } from '@/composables/useBreakpoint'

const authStore = useAuthStore()
const { t } = useI18n()

const profile = ref({
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  country: '',
  address: '',
})

// Import all countries from JSON
const countries = ref(CountryCodes)

// Computed properties for alerts
const accountStatus = computed(() => authStore.user?.status || 'unknown')
const isSuspended = computed(() => accountStatus.value === 'suspended')
const isActive = computed(() => accountStatus.value === 'active')

const accountCreatedDate = computed(() => {
  if (!authStore.user?.created_at) return ''
  return moment(authStore.user.created_at).format('MMMM D, YYYY, hh:mm A')
})

// Load user data from auth store
const loadUserData = () => {
  if (authStore.user) {
    profile.value.firstName = authStore.user.name || ''
    profile.value.lastName = authStore.user.l_name || ''
    profile.value.email = authStore.user.email || ''
    profile.value.phone = authStore.user.phone_number || ''
    profile.value.country = authStore.user.country || ''
    profile.value.address = authStore.user.adress || authStore.user.address || ''
  }
}

onMounted(() => {
  loadUserData()
})

// ---------------------------------------------------------------------------
// Design v2 — presentation only. The profile is shown as read-only values,
// as in the mockup (the old page used read-only inputs).
// ---------------------------------------------------------------------------
const isDesktop = useIsDesktop()

// Sign-up stores the 2-letter country code; older accounts may hold the name.
// Either way, show the country's name (the old dropdown matched names only,
// so a code showed "Select Country").
const countryName = computed(() => {
  const value = profile.value.country
  if (!value) return ''
  const match = countries.value.find((c) => c.code === value || c.name === value)
  return match ? match.name : value
})

const rows = computed(() => [
  { key: 'first-name', label: t('userSettings.firstName'), value: profile.value.firstName },
  { key: 'last-name', label: t('userSettings.lastName'), value: profile.value.lastName },
  { key: 'email', label: t('userSettings.email'), value: profile.value.email, ltr: true },
  { key: 'phone', label: t('userSettings.phoneNumber'), value: profile.value.phone, ltr: true },
  { key: 'country', label: t('userSettings.country'), value: countryName.value, wide: true },
  { key: 'address', label: t('userSettings.address'), value: profile.value.address, wide: true },
])
</script>

<template>
  <div class="pf" :class="{ 'is-desk': isDesktop }">
    <!-- Website: page title (on phones the top bar shows it) -->
    <header v-if="isDesktop" class="ds-page-head pf-head">
      <div class="pf-title-row">
        <h1 class="ds-h1">{{ $t('userSettings.title') }}</h1>
        <span v-if="isActive" class="ds-pill ds-pill-up">
          <i class="ph ph-check-circle"></i>{{ $t('common.active') }}
        </span>
      </div>
    </header>

    <div class="pf-body">
      <!-- Suspended account -->
      <div v-if="isSuspended" class="ds-banner ds-danger" role="alert">
        <i class="ph ph-prohibit"></i>
        <div>
          <div class="ds-banner-title">{{ $t('userSettings.accountSuspended') }}</div>
          <div class="ds-banner-text">{{ $t('userSettings.accountSuspendedDesc') }}</div>
        </div>
      </div>

      <!-- Personal information -->
      <section class="pf-section">
        <div class="pf-section-head">
          <h2 class="ds-section-title">{{ $t('userSettings.personalInfo') }}</h2>
          <span v-if="isActive && !isDesktop" class="ds-pill ds-pill-up ds-pill-sm">
            <i class="ph ph-check-circle"></i>{{ $t('common.active') }}
          </span>
        </div>
        <p class="pf-desc">{{ $t('userSettings.personalInfoDesc') }}</p>

        <dl class="ds-card pf-list">
          <div
            v-for="row in rows"
            :key="row.key"
            class="ds-kv pf-row"
            :class="{ 'is-wide': row.wide }"
          >
            <dt>{{ row.label }}</dt>
            <dd v-if="row.value" :class="{ 'ds-ltr': row.ltr }">
              <bdi>{{ row.value }}</bdi>
            </dd>
            <dd v-else class="ds-t-3">-</dd>
          </div>
        </dl>

        <p class="pf-note">
          <i class="ph ph-info"></i>
          <span
            ><b>{{ $t('userSettings.profileInformation') }}.</b>
            {{ $t('userSettings.readOnlyNote') }}</span
          >
        </p>
      </section>

      <!-- Password and account age -->
      <div class="pf-foot">
        <p class="pf-created">
          <template v-if="accountCreatedDate"
            >{{ $t('user.accountCreated') }} <bdi>{{ accountCreatedDate }}</bdi></template
          >
          <template v-else>{{ $t('user.accountCreatedNotAvailable') }}</template>
        </p>
        <RouterLink to="/user/security" class="ds-btn ds-btn-secondary pf-password">
          <i class="ph ph-key"></i>
          <span class="ds-btn-label">{{ $t('userSettings.changePassword') }}</span>
        </RouterLink>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ======================== App layout ======================== */
.pf-body {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 8px var(--gutter) 0;
}
.pf-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.pf-section-head .ds-section-title {
  margin: 0;
}
.pf-desc {
  margin-top: 4px;
  font-size: 13px;
  color: var(--text-2);
}
.pf-list {
  margin: 14px 0 0;
  padding: 4px 16px;
}
.pf-row dd {
  max-width: 62%;
  overflow-wrap: anywhere;
}
.pf-row.is-wide dd {
  white-space: pre-line;
}
.pf-note {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 10px;
  padding-inline: 4px;
  font-size: 12.5px;
  color: var(--text-3);
}
.pf-note i {
  flex: none;
  margin-top: 1px;
  font-size: 15px;
}
.pf-note b {
  font-weight: 600;
  color: var(--text-2);
}
.pf-foot {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.pf-created {
  font-size: 12.5px;
  color: var(--text-3);
  text-align: center;
}
.pf-password {
  width: 100%;
}

/* ======================== Website layout ======================== */
.pf.is-desk .pf-head {
  margin-bottom: 18px;
}
.pf-title-row {
  display: flex;
  align-items: center;
  gap: 12px;
}
.pf.is-desk .pf-body {
  padding: 0;
}
/* two columns of values; the address spans both */
.pf.is-desk .pf-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 32px;
  padding: 6px 22px;
}
.pf.is-desk .pf-row {
  border-top: 0;
}
.pf.is-desk .pf-row:nth-child(n + 3) {
  border-top: 1px solid var(--line);
}
.pf.is-desk .pf-row.is-wide {
  grid-column: 1 / -1;
}
.pf.is-desk .pf-foot {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding-top: 18px;
  border-top: 1px solid var(--line);
}
.pf.is-desk .pf-created {
  text-align: start;
}
.pf.is-desk .pf-password {
  width: auto;
}
</style>
