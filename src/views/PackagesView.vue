<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import InputNumber from 'primevue/inputnumber'
import { useToast } from 'primevue/usetoast'
import { useAuthStore } from '@/stores/auth'
import DsSheet from '@/components/v2/DsSheet.vue'
import DsSeg from '@/components/v2/DsSeg.vue'
import { useIsDesktop } from '@/composables/useBreakpoint'
import { usePlansStore } from '@/stores/plans'

const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()
const { t, locale } = useI18n()

// Packages and applications from the last visit show at once; the requests
// below still run every time and replace them (see stores/plans.js).
const plansStore = usePlansStore()

const packages = ref([])
const loading = ref(false)
const joinDialogVisible = ref(false)
const selectedPackage = ref(null)
const investmentAmount = ref(null)
const submitting = ref(false)

// User's plan applications, keyed by plan id (investment type only)
const mySubscriptions = ref([])

const fetchMySubscriptions = async () => {
  if (!authStore.isLoggedIn) return
  try {
    const resp = await window.API.post('/my-plan-subscriptions', {})
    const rows = resp.data?.data
    mySubscriptions.value = Array.isArray(rows) ? rows : []
    plansStore.setSubscriptions(authStore.user?.id, mySubscriptions.value)
  } catch (error) {
    console.error('Error fetching plan subscriptions:', error)
  }
}

const subscriptionFor = (pkg) => {
  // The latest application wins (list is sorted newest first by the API)
  return (
    mySubscriptions.value.find(
      (s) => s.plan_type === 'investment' && Number(s.plan_id) === Number(pkg.id),
    ) || null
  )
}

// Fetch packages from API
const fetchPackages = async () => {
  // The skeleton only shows when there is nothing from a previous visit
  loading.value = !plansStore.packages
  try {
    const resp = await window.API.post('/get-package-list', {})
    const data = resp.data

    if (Array.isArray(data)) {
      packages.value = data
      plansStore.packages = data
    } else {
      toast.add({
        severity: 'error',
        summary: t('packages.error'),
        detail: t('packages.failedToLoad'),
        life: 3000,
      })
    }
  } catch (error) {
    console.error('Error fetching packages:', error)
    toast.add({
      severity: 'error',
      summary: t('packages.error'),
      detail: t('packages.failedToLoadRetry'),
      life: 3000,
    })
  } finally {
    loading.value = false
  }
}

// Format price display
const formatPrice = (price) => {
  if (!price) return '0'
  return price.toString().replace(/,/g, '')
}

// Check if package is popular (can be based on type or custom logic)
const isPopular = (pkg) => {
  return pkg.type === 'Main' || pkg.name?.toLowerCase().includes('silver')
}

// Handle Join Now button click
const handleJoinNow = (pkg) => {
  if (!authStore.isLoggedIn) {
    toast.add({
      severity: 'info',
      summary: t('packages.loginRequired'),
      detail: t('packages.loginToJoin'),
      life: 3000,
    })
    router.push({ name: 'login' })
    return
  }

  if (subscriptionFor(pkg)?.status === 'Pending') {
    toast.add({
      severity: 'info',
      summary: t('packages.applicationPending'),
      detail: t('packages.applicationPendingDetail'),
      life: 4000,
    })
    return
  }

  selectedPackage.value = pkg
  investmentAmount.value = parseFloat(formatPrice(pkg.min_price))
  joinDialogVisible.value = true
}

// Handle join package submission — creates a pending application the admin must approve
const submitJoinPackage = async () => {
  if (!investmentAmount.value) {
    toast.add({
      severity: 'error',
      summary: t('packages.validationError'),
      detail: t('packages.enterInvestmentAmount'),
      life: 3000,
    })
    return
  }

  const minPrice = parseFloat(formatPrice(selectedPackage.value.min_price))
  if (minPrice && investmentAmount.value < minPrice) {
    toast.add({
      severity: 'error',
      summary: t('packages.invalidAmount'),
      detail: t('packages.minimumIs', { amount: minPrice }),
      life: 3000,
    })
    return
  }

  const maxPrice = parseFloat(formatPrice(selectedPackage.value.max_price))
  if (maxPrice && investmentAmount.value > maxPrice) {
    toast.add({
      severity: 'error',
      summary: t('packages.invalidAmount'),
      detail: t('packages.maximumIs', { amount: maxPrice }),
      life: 3000,
    })
    return
  }

  submitting.value = true
  try {
    await window.API.post('/apply-plan', {
      plan_type: 'investment',
      plan_id: selectedPackage.value.id,
      amount: investmentAmount.value,
    })

    toast.add({
      severity: 'success',
      summary: t('packages.success'),
      detail: t('packages.applySuccess'),
      life: 5000,
    })

    joinDialogVisible.value = false
    investmentAmount.value = null
    selectedPackage.value = null
    await fetchMySubscriptions()
  } catch (error) {
    const message = error?.response?.data?.message || t('packages.applyFailed')
    toast.add({
      severity: 'error',
      summary: t('packages.error'),
      detail: message,
      life: 4000,
    })
  } finally {
    submitting.value = false
  }
}

// Build features list from package data
const getPackageFeatures = (pkg) => {
  const features = []

  if (pkg.min_price) {
    features.push(t('packages.features.minInvestment', { amount: formatPrice(pkg.min_price) }))
  }

  if (pkg.max_price) {
    features.push(t('packages.features.maxInvestment', { amount: pkg.max_price }))
  }

  if (pkg.expected_return) {
    features.push(t('packages.features.expectedReturn', { amount: pkg.expected_return }))
  }

  if (pkg.increment_interval && pkg.increment_amount) {
    features.push(
      t('packages.features.increment', {
        amount: pkg.increment_amount,
        type: pkg.increment_type || '',
        interval: pkg.increment_interval,
      }),
    )
  }

  if (pkg.expiration) {
    features.push(t('packages.features.duration', { duration: pkg.expiration }))
  }

  if (pkg.w_limit) {
    features.push(t('packages.features.withdrawalLimit', { amount: pkg.w_limit }))
  }

  if (pkg.gift) {
    features.push(t('packages.features.giftBonus', { amount: pkg.gift }))
  }

  if (pkg.daily_trade_limit) {
    features.push(t('packages.features.dailyTradeLimit', { limit: pkg.daily_trade_limit }))
  }

  if (pkg.total_trade_limit) {
    features.push(t('packages.features.totalTradeLimit', { limit: pkg.total_trade_limit }))
  }

  // Custom checkpoints defined per-plan in the admin panel. Prefer the current
  // language's translations (features_translations[locale]); fall back to the
  // base `features` list (English) when a language has no translation.
  const parseList = (val) => {
    if (typeof val === 'string') {
      try {
        val = JSON.parse(val)
      } catch {
        return []
      }
    }
    return Array.isArray(val) ? val : []
  }

  let translations = pkg.features_translations
  if (typeof translations === 'string') {
    try {
      translations = JSON.parse(translations)
    } catch {
      translations = null
    }
  }
  const localized =
    translations && typeof translations === 'object' ? parseList(translations[locale.value]) : []
  const custom = localized.length ? localized : parseList(pkg.features)

  custom.forEach((feature) => {
    if (feature) features.push(feature)
  })

  return features
}

onMounted(() => {
  if (plansStore.packages) packages.value = plansStore.packages
  const keptSubscriptions = plansStore.getSubscriptions(authStore.user?.id)
  if (authStore.isLoggedIn && keptSubscriptions) mySubscriptions.value = keptSubscriptions
  fetchPackages()
  fetchMySubscriptions()
})

// ---------------------------------------------------------------------------
// Design v2 — presentation only. The requests, validation and messages above
// are unchanged.
// ---------------------------------------------------------------------------
const isDesktop = useIsDesktop()

// App layout: Packages and AI Technology sit under one Plans tab, as in the
// mockup. Picking AI Technology opens its page (its own route and requests).
const plansTab = ref('packages')
// computed so the labels follow a language switch
const planTabs = computed(() => [
  { value: 'packages', label: t('common.packages') },
  { value: 'ai', label: t('common.aiTechnology') },
])
// replace, not push: the switch is part of one screen, so Back leaves Plans.
watch(plansTab, (value) => {
  if (value === 'ai') router.replace({ name: 'ai-technology' })
})

// "All details" panel, one card at a time
const expanded = ref(null)
const toggleDetails = (pkg) => {
  expanded.value = expanded.value === pkg.id ? null : pkg.id
}

// Amounts with thousands separators; cents only when there are any.
const amountText = (value) => {
  const num = parseFloat(formatPrice(value))
  if (Number.isNaN(num)) return ''
  return num.toLocaleString('en-US', {
    minimumFractionDigits: num % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  })
}
const money = (value) => {
  if (value === null || value === undefined || value === '') return '-'
  const text = amountText(value)
  return text ? '$' + text : '-'
}
const hasValue = (value) => value !== null && value !== undefined && value !== ''

// The plan's own checkpoints from the admin panel (in the current language):
// the full feature list minus the standard lines built from the plan fields.
const customFeatures = (pkg) => {
  const standard = getPackageFeatures({ ...pkg, features: null, features_translations: null })
  return getPackageFeatures(pkg).slice(standard.length)
}

// Info the admin unticked for this plan (`hidden_fields`): it is left out of
// the card and the join sheet. Nothing set means everything shows.
const hiddenFields = (pkg) => {
  let list = pkg?.hidden_fields
  if (typeof list === 'string') {
    try {
      list = JSON.parse(list)
    } catch {
      list = null
    }
  }
  return Array.isArray(list) ? list : []
}
const shows = (pkg, field) => !hiddenFields(pkg).includes(field)

const SPEC_FIELDS = ['expected_return', 'expiration', 'w_limit', 'gift']
const hasSpecs = (pkg) => SPEC_FIELDS.some((field) => shows(pkg, field))

// What the "All details" panel would list; the button goes when that is nothing
const detailRows = (pkg) => ({
  min: shows(pkg, 'min_price') && hasValue(pkg.min_price),
  max: shows(pkg, 'max_price') && hasValue(pkg.max_price),
  increment: shows(pkg, 'increment') && !!pkg.increment_interval && !!pkg.increment_amount,
  daily: shows(pkg, 'daily_trade_limit') && !!pkg.daily_trade_limit,
  total: shows(pkg, 'total_trade_limit') && !!pkg.total_trade_limit,
})
const hasDetails = (pkg) => Object.values(detailRows(pkg)).some(Boolean)

const statusOf = (pkg) => subscriptionFor(pkg)?.status || ''
const STATUS_PILL = {
  Pending: 'ds-pill-warn',
  Approved: 'ds-pill-up',
  Rejected: 'ds-pill-down',
  Completed: '',
}
const STATUS_ICON = {
  Pending: 'ph-clock',
  Approved: 'ph-check-circle',
  Rejected: 'ph-x-circle',
  Completed: 'ph-flag-checkered',
}
const statusText = (status) => t(`packages.status.${status.toLowerCase()}`)
</script>

<template>
  <div :class="isDesktop ? 'ds-page' : 'pk'">
    <!-- Header -->
    <header v-if="isDesktop" class="ds-page-head">
      <div>
        <h1 class="ds-h1">{{ t('packages.title') }}</h1>
        <p class="ds-sub">{{ t('packages.subtitle') }}</p>
      </div>
    </header>
    <template v-else>
      <header class="pk-head ds-pad">
        <h1 class="pk-title">{{ t('bottomNav.plans') }}</h1>
      </header>
      <div class="ds-pad pk-seg">
        <DsSeg v-model="plansTab" :options="planTabs" :label="t('bottomNav.plans')" />
      </div>
      <p class="ds-pad pk-sub">{{ t('packages.subtitle') }}</p>
    </template>

    <div :class="isDesktop ? '' : 'ds-pad'">
      <!-- Loading -->
      <div v-if="loading" class="pk-list" aria-hidden="true">
        <div v-for="n in 3" :key="n" class="ds-card pk-card">
          <div class="ds-skel" style="width: 110px; height: 18px"></div>
          <div class="ds-skel" style="width: 80px; height: 12px; margin-top: 8px"></div>
          <div class="ds-skel" style="width: 150px; height: 30px; margin-top: 22px"></div>
          <div class="pk-specs">
            <div v-for="m in 4" :key="m" class="ds-skel" style="height: 52px"></div>
          </div>
        </div>
      </div>

      <!-- No packages -->
      <div v-else-if="packages.length === 0" class="ds-card ds-empty">
        <div class="ds-empty-icon"><i class="ph ph-package"></i></div>
        <div class="ds-empty-title">{{ t('packages.noPackages') }}</div>
      </div>

      <!-- Package cards -->
      <div v-else class="pk-list">
        <article
          v-for="(pkg, index) in packages"
          :key="pkg.id"
          class="ds-card pk-card ds-rise"
          :class="{ 'is-popular': isPopular(pkg) }"
          :style="{ '--i': index }"
        >
          <div class="pk-top">
            <img v-if="pkg.plan_logo_url" :src="pkg.plan_logo_url" alt="" class="pk-logo" />
            <div class="pk-id">
              <h3 class="pk-name">
                <bdi>{{ pkg.name }}</bdi>
              </h3>
              <div v-if="pkg.type && shows(pkg, 'type')" class="pk-type">
                {{ t('packages.packageType', { type: pkg.type }) }}
              </div>
            </div>
            <div class="pk-tags">
              <span v-if="isPopular(pkg)" class="ds-pill ds-pill-accent">{{
                t('packages.mostPopular')
              }}</span>
              <span
                v-if="statusOf(pkg) === 'Rejected' || statusOf(pkg) === 'Completed'"
                class="ds-pill"
                :class="STATUS_PILL[statusOf(pkg)]"
              >
                <i :class="['ph', STATUS_ICON[statusOf(pkg)]]"></i>{{ statusText(statusOf(pkg)) }}
              </span>
            </div>
          </div>

          <div v-if="shows(pkg, 'price')" class="pk-price">
            <span>{{ t('packages.startingInvestment') }}</span>
            <div class="pk-amount">
              <span class="ds-ltr">{{ money(pkg.price) }}</span>
            </div>
          </div>

          <div v-if="hasSpecs(pkg)" class="pk-specs">
            <div v-if="shows(pkg, 'expected_return')">
              <span>{{ t('packages.details.expectedReturn') }}</span>
              <b
                ><bdi>{{ pkg.expected_return || '-' }}</bdi></b
              >
            </div>
            <div v-if="shows(pkg, 'expiration')">
              <span>{{ t('packages.dialog.duration') }}</span>
              <b
                ><bdi>{{ pkg.expiration || '-' }}</bdi></b
              >
            </div>
            <div v-if="shows(pkg, 'w_limit')">
              <span>{{ t('packages.details.withdrawalLimit') }}</span>
              <b
                ><span class="ds-ltr">{{ money(pkg.w_limit) }}</span></b
              >
            </div>
            <div v-if="shows(pkg, 'gift')">
              <span>{{ t('packages.details.giftBonus') }}</span>
              <b
                ><span class="ds-ltr">{{ parseFloat(pkg.gift) ? money(pkg.gift) : '-' }}</span></b
              >
            </div>
          </div>

          <!-- The plan's own checkpoints: always visible -->
          <ul v-if="customFeatures(pkg).length" class="pk-feats">
            <li v-for="(feature, idx) in customFeatures(pkg)" :key="idx">
              <i class="ph-fill ph-check-circle"></i><span dir="auto">{{ feature }}</span>
            </li>
          </ul>

          <div v-if="hasDetails(pkg)" class="ds-reveal" :class="{ 'is-open': expanded === pkg.id }">
            <div :id="`pk-more-${pkg.id}`">
              <dl class="pk-more">
                <div v-if="detailRows(pkg).min" class="ds-kv">
                  <dt>{{ t('packages.dialog.minInvestment') }}</dt>
                  <dd class="ds-ltr">{{ money(pkg.min_price) }}</dd>
                </div>
                <div v-if="detailRows(pkg).max" class="ds-kv">
                  <dt>{{ t('packages.dialog.maxInvestment') }}</dt>
                  <dd class="ds-ltr">{{ money(pkg.max_price) }}</dd>
                </div>
                <div v-if="detailRows(pkg).increment" class="ds-kv">
                  <dt>{{ t('packages.details.increment') }}</dt>
                  <dd>
                    <bdi
                      >{{ pkg.increment_amount }} {{ pkg.increment_type || '' }}
                      {{ pkg.increment_interval }}</bdi
                    >
                  </dd>
                </div>
                <div v-if="detailRows(pkg).daily" class="ds-kv">
                  <dt>{{ t('packages.details.dailyTradeLimit') }}</dt>
                  <dd>{{ pkg.daily_trade_limit }}</dd>
                </div>
                <div v-if="detailRows(pkg).total" class="ds-kv">
                  <dt>{{ t('packages.details.totalTradeLimit') }}</dt>
                  <dd>{{ pkg.total_trade_limit }}</dd>
                </div>
              </dl>
            </div>
          </div>

          <div class="pk-actions">
            <button
              v-if="hasDetails(pkg)"
              type="button"
              class="ds-btn ds-btn-ghost ds-btn-sm pk-more-btn"
              :aria-expanded="expanded === pkg.id"
              :aria-controls="`pk-more-${pkg.id}`"
              @click="toggleDetails(pkg)"
            >
              {{
                expanded === pkg.id
                  ? t('packages.details.lessDetails')
                  : t('packages.details.allDetails')
              }}
              <i class="ph ph-caret-down pk-caret" :class="{ 'is-open': expanded === pkg.id }"></i>
            </button>
            <span v-if="statusOf(pkg) === 'Pending'" class="ds-pill ds-pill-warn">
              <i class="ph ph-clock"></i>{{ t('packages.applicationPending') }}
            </span>
            <button
              v-else
              type="button"
              class="ds-btn ds-btn-sm"
              :class="
                statusOf(pkg) === 'Approved'
                  ? 'ds-btn-secondary'
                  : isPopular(pkg)
                    ? 'ds-btn-primary'
                    : 'ds-btn-tint'
              "
              @click="handleJoinNow(pkg)"
            >
              <template v-if="statusOf(pkg) === 'Approved'">
                <i class="ph ph-check"></i>{{ t('packages.status.approved') }}
              </template>
              <template v-else>{{ t('packages.joinNow') }}</template>
            </button>
          </div>
        </article>
      </div>

      <!-- Contact support -->
      <section class="ds-card pk-help">
        <span class="pk-help-icon"><i class="ph ph-lifebuoy"></i></span>
        <p class="pk-help-text">{{ t('packages.helpText') }}</p>
        <button
          type="button"
          class="ds-btn ds-btn-secondary ds-btn-sm"
          @click="router.push({ name: 'support' })"
        >
          <i class="ph ph-envelope-simple"></i>
          <span class="ds-btn-label">{{ t('packages.contactSupport') }}</span>
        </button>
      </section>
    </div>

    <!-- Join package -->
    <DsSheet
      v-model:open="joinDialogVisible"
      :title="selectedPackage ? t('packages.dialog.title', { name: selectedPackage.name }) : ''"
    >
      <div v-if="selectedPackage" class="ds-stack-16">
        <dl
          v-if="
            shows(selectedPackage, 'min_price') ||
            (selectedPackage.max_price && shows(selectedPackage, 'max_price')) ||
            (selectedPackage.expiration && shows(selectedPackage, 'expiration'))
          "
          class="ds-card pk-sheet-kv"
        >
          <div v-if="shows(selectedPackage, 'min_price')" class="ds-kv">
            <dt>{{ t('packages.dialog.minInvestment') }}</dt>
            <dd class="ds-ltr">{{ money(selectedPackage.min_price) }}</dd>
          </div>
          <div
            v-if="selectedPackage.max_price && shows(selectedPackage, 'max_price')"
            class="ds-kv"
          >
            <dt>{{ t('packages.dialog.maxInvestment') }}</dt>
            <dd class="ds-ltr">{{ money(selectedPackage.max_price) }}</dd>
          </div>
          <div
            v-if="selectedPackage.expiration && shows(selectedPackage, 'expiration')"
            class="ds-kv"
          >
            <dt>{{ t('packages.dialog.duration') }}</dt>
            <dd>
              <bdi>{{ selectedPackage.expiration }}</bdi>
            </dd>
          </div>
        </dl>

        <div class="ds-field">
          <label for="investment" class="ds-field-label">
            {{ t('packages.dialog.investmentAmount') }}
          </label>
          <div class="ds-input-wrap">
            <InputNumber
              v-model="investmentAmount"
              input-id="investment"
              mode="currency"
              currency="USD"
              locale="en-US"
              :min="parseFloat(formatPrice(selectedPackage?.min_price))"
              :placeholder="t('packages.dialog.enterAmount')"
              :pt="{ root: { class: 'ds-num-field' } }"
            />
          </div>
          <p class="ds-field-help">
            {{ t('packages.dialog.minimum', { amount: amountText(selectedPackage?.min_price) }) }}
          </p>
        </div>

        <div class="ds-banner ds-info">
          <i class="ph ph-info"></i>
          <div class="ds-banner-text">{{ t('packages.dialog.termsInfo') }}</div>
        </div>
      </div>
      <template #foot>
        <div class="ds-grid-2">
          <button
            type="button"
            class="ds-btn ds-btn-secondary ds-btn-lg"
            :disabled="submitting"
            @click="joinDialogVisible = false"
          >
            {{ t('common.cancel') }}
          </button>
          <button
            type="button"
            class="ds-btn ds-btn-primary ds-btn-lg"
            :class="{ 'is-loading': submitting }"
            :disabled="submitting"
            @click="submitJoinPackage"
          >
            <span class="ds-btn-label">{{ t('packages.dialog.joinPackage') }}</span>
          </button>
        </div>
      </template>
    </DsSheet>
  </div>
</template>

<style scoped>
/* ======================== App layout ======================== */
.pk {
  padding-bottom: 16px;
}
@media (min-width: 768px) {
  .pk {
    max-width: 720px;
    margin: 0 auto;
  }
}
.pk-head {
  padding-top: 4px;
}
.pk-title {
  font-size: 32px;
  line-height: 1.1;
  font-weight: 650;
  letter-spacing: -0.028em;
}
.pk-seg {
  margin-top: 14px;
}
.pk-sub {
  margin: 18px 0 16px;
  padding-inline: calc(var(--gutter) + 4px);
  font-size: 13px;
  color: var(--text-2);
}
.pk-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* ---- Package card (mockup: pkg) ---- */
.pk-card {
  padding: 18px;
}
.pk-card.is-popular {
  background:
    radial-gradient(130% 80% at 100% 0%, var(--accent-soft), transparent 60%), var(--bg-raised);
  border-color: var(--accent-soft);
}
[dir='rtl'] .pk-card.is-popular {
  background:
    radial-gradient(130% 80% at 0% 0%, var(--accent-soft), transparent 60%), var(--bg-raised);
}
.pk-top {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}
.pk-logo {
  flex: none;
  width: 40px;
  height: 40px;
  object-fit: contain;
  border-radius: 12px;
}
.pk-id {
  flex: 1;
  min-width: 0;
}
.pk-name {
  font-size: 20px;
  font-weight: 650;
  letter-spacing: -0.02em;
}
.pk-type {
  font-size: 13px;
  color: var(--text-3);
}
.pk-tags {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}
.pk-price {
  margin-top: 16px;
}
.pk-price > span {
  font-size: 13px;
  color: var(--text-3);
}
.pk-amount {
  font-size: 30px;
  font-weight: 650;
  letter-spacing: -0.03em;
  line-height: 1.15;
}
.pk-specs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 16px;
}
.pk-specs > div:not(.ds-skel) {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: 10px 12px;
  border-radius: var(--r-tile);
  background: var(--fill);
}
html.dark .pk-specs > div:not(.ds-skel) {
  background: rgb(255 255 255 / 0.035);
}
/* An odd last tile fills its row instead of leaving a hole */
.pk-specs > div:last-child:nth-child(odd) {
  grid-column: 1 / -1;
}
.pk-specs > div > span {
  font-size: 11.5px;
  color: var(--text-3);
}
.pk-specs b {
  font-size: 14px;
  font-weight: 620;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pk-more {
  margin: 0;
  padding-top: 10px;
}
.pk-feats {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 16px 0 0;
  padding: 0;
  font-size: 14px;
  color: var(--text-2);
}
.pk-feats li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.pk-feats i {
  flex: none;
  margin-top: 2px;
  font-size: 16px;
  color: var(--up);
}
.pk-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 14px;
}
/* Join stays at the end when there is no details button */
.pk-actions > :only-child {
  margin-inline-start: auto;
}
.pk-more-btn {
  padding-inline: 4px;
  margin-inline-start: -4px;
}
.pk-caret {
  transition: transform 300ms var(--ease-ios);
}
.pk-caret.is-open {
  transform: rotate(180deg);
}

/* ---- Contact support ---- */
.pk-help {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
  padding: 14px 16px;
}
.pk-help-icon {
  flex: none;
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 12px;
  background: var(--fill);
  color: var(--text-2);
  font-size: 19px;
}
.pk-help-text {
  flex: 1;
  min-width: 0;
  font-size: 14px;
  color: var(--text-2);
}

/* ---- Join sheet ---- */
.pk-sheet-kv {
  margin: 0;
  padding: 4px 16px;
  box-shadow: none;
}

/* ======================== Website layout ======================== */
.ds-page .pk-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
  align-items: start;
}
@media (max-width: 1179px) {
  .ds-page .pk-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.ds-page .pk-card {
  padding: 22px;
}
.ds-page .pk-help {
  margin-top: 24px;
  padding: 16px 20px;
}
</style>
