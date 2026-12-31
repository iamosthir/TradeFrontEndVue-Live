<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { usePlansStore } from '@/stores/plans'
import { useIsDesktop } from '@/composables/useBreakpoint'
import ClientTypeBadge from '@/components/common/ClientTypeBadge.vue'

// Every account type with the checkpoints written for it in the admin panel,
// in the order set there. The visitor's own type is marked.
const { t, locale } = useI18n()
const authStore = useAuthStore()
const plansStore = usePlansStore()
const isDesktop = useIsDesktop()

const loading = ref(false)
const failed = ref(false)
const types = computed(() => plansStore.clientTypes ?? [])

const fetchTypes = async () => {
  // The skeleton only shows when there is nothing from a previous visit
  loading.value = !plansStore.clientTypes
  failed.value = false
  try {
    const { data } = await window.API.post('/get-client-types', {})
    if (!Array.isArray(data)) throw new Error('Unexpected account types response')
    plansStore.clientTypes = data
  } catch (error) {
    console.error('Error fetching account types:', error)
    failed.value = !plansStore.clientTypes
  } finally {
    loading.value = false
  }
}

// In the visitor's language, or in English when that language has none
const checkpointsOf = (type) => {
  const translated = type.checkpoints_translations?.[locale.value]
  return translated?.length ? translated : (type.checkpoints ?? [])
}

const isCurrent = (type) => authStore.isLoggedIn && authStore.clientType?.id === type.id

// Signed in, the app's top bar already shows the page title
const showTitle = computed(() => isDesktop.value || !authStore.isLoggedIn)

onMounted(fetchTypes)
</script>

<template>
  <div class="act" :class="{ 'ds-page': isDesktop, 'ds-pad': !isDesktop }">
    <header :class="isDesktop ? 'ds-page-head' : 'act-head'">
      <div>
        <h1 :class="showTitle ? 'ds-h1' : 'sr-only'">{{ t('accountTypes.title') }}</h1>
        <p class="ds-sub">{{ t('accountTypes.subtitle') }}</p>
      </div>
    </header>

    <!-- Loading -->
    <div v-if="loading" class="act-list" aria-hidden="true">
      <div v-for="n in 3" :key="n" class="ds-card act-card">
        <div class="act-top">
          <div class="ds-skel" style="width: 48px; height: 48px; border-radius: 50%"></div>
          <div class="ds-skel" style="width: 110px; height: 20px"></div>
        </div>
        <div class="act-points">
          <div v-for="m in 3" :key="m" class="ds-skel" style="height: 14px"></div>
        </div>
      </div>
    </div>

    <!-- Could not load -->
    <div v-else-if="failed" class="ds-card ds-empty" role="alert">
      <div class="ds-empty-icon"><i class="ph ph-warning-circle"></i></div>
      <div class="ds-empty-title">{{ t('accountTypes.loadFailed') }}</div>
      <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" @click="fetchTypes">
        <span class="ds-btn-label">{{ t('accountTypes.retry') }}</span>
      </button>
    </div>

    <!-- None yet -->
    <div v-else-if="!types.length" class="ds-card ds-empty">
      <div class="ds-empty-icon"><i class="ph ph-medal"></i></div>
      <div class="ds-empty-title">{{ t('accountTypes.empty') }}</div>
    </div>

    <ul v-else class="act-list">
      <li
        v-for="(type, index) in types"
        :key="type.id"
        class="ds-card act-card ds-rise"
        :class="{ 'is-current': isCurrent(type) }"
        :style="{ '--i': index }"
      >
        <div class="act-top">
          <ClientTypeBadge :type="type" size="xl" decorative aria-hidden="true" />
          <div class="act-id">
            <h2 class="act-name">
              <bdi>{{ type.name }}</bdi>
            </h2>
            <span v-if="isCurrent(type)" class="ds-pill ds-pill-accent">
              <i class="ph ph-check"></i>{{ t('accountTypes.current') }}
            </span>
          </div>
        </div>
        <ul v-if="checkpointsOf(type).length" class="act-points">
          <li v-for="(point, i) in checkpointsOf(type)" :key="i">
            <i class="ph-fill ph-check-circle" aria-hidden="true"></i
            ><span dir="auto">{{ point }}</span>
          </li>
        </ul>
      </li>
    </ul>

    <!-- Contact support -->
    <section class="ds-card act-help">
      <span class="act-help-icon"><i class="ph ph-lifebuoy"></i></span>
      <p class="act-help-text">{{ t('accountTypes.helpText') }}</p>
      <RouterLink :to="{ name: 'support' }" class="ds-btn ds-btn-secondary ds-btn-sm">
        <i class="ph ph-envelope-simple"></i>
        <span class="ds-btn-label">{{ t('packages.contactSupport') }}</span>
      </RouterLink>
    </section>
  </div>
</template>

<style scoped>
.act-head {
  padding: 4px 4px 16px;
}
.act-list {
  display: grid;
  gap: 16px;
}
.act-card {
  padding: 18px;
}
.act-card.is-current {
  border-color: var(--accent);
}
.act-top {
  display: flex;
  align-items: center;
  gap: 14px;
}
.act-id {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 5px;
  min-width: 0;
}
.act-name {
  font-size: 20px;
  font-weight: 650;
  letter-spacing: -0.02em;
  line-height: 1.2;
  overflow-wrap: anywhere;
}
.act-points {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--line);
  font-size: 14px;
  color: var(--text-2);
}
.act-points li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.act-points li > span {
  min-width: 0;
  overflow-wrap: anywhere;
}
.act-points i {
  flex: none;
  margin-top: 2px;
  font-size: 16px;
  color: var(--up);
}
.act-help {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
  padding: 14px 16px;
}
.act-help-icon {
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
.act-help-text {
  flex: 1 1 180px;
  min-width: 0;
  font-size: 14px;
  color: var(--text-2);
}

@media (min-width: 640px) {
  .act-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (min-width: 1180px) {
  .act-list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 20px;
  }
}
@media (min-width: 1024px) {
  .act-card {
    padding: 22px;
  }
  .act-help {
    margin-top: 24px;
    padding: 16px 20px;
  }
}
</style>
