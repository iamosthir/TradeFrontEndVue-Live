<script setup>
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSiteSettingsStore } from '@/stores/siteSettings'
import { useBrandLogo } from '@/composables/useBrandLogo'
import { useIsDesktop } from '@/composables/useBreakpoint'

const { t } = useI18n()
const siteSettingsStore = useSiteSettingsStore()

const settings = computed(() => siteSettingsStore.settings)

// Get site name
const siteName = computed(() => siteSettingsStore.siteName)

// Get site description
const siteDescription = computed(() => siteSettingsStore.siteDescription)

// Get contact email
const contactEmail = computed(() => siteSettingsStore.contactEmail)

// Get site address (legacy field, may not be present)
const siteAddress = computed(() => settings.value?.site_address || '')

// Logo follows the active theme (dark logo in dark themes, light logo in light).
const { logoSrc: logoUrl } = useBrandLogo()

// Get site statistics
const statistics = computed(() => {
  return [
    {
      label: t('support.totalInvestors'),
      value: Number(settings.value?.total_investors) || 0,
      icon: 'pi-users',
    },
    {
      label: t('support.activeInvestors'),
      value: Number(settings.value?.active_investors) || 0,
      icon: 'pi-user-plus',
    },
    {
      label: t('support.contractedCompanies'),
      value: Number(settings.value?.contracted_companies) || 0,
      icon: 'pi-building',
    },
  ]
})

// Handle email click
const handleEmailClick = () => {
  if (contactEmail.value) {
    window.location.href = `mailto:${contactEmail.value}`
  }
}

// Handle external link click
const handleVisitWebsite = () => {
  const url = settings.value?.frontend_url || settings.value?.external_link
  if (url) {
    window.open(url, '_blank')
  }
}

onMounted(async () => {
  // Ensure settings are loaded
  if (!siteSettingsStore.settings) {
    await siteSettingsStore.fetchSiteSettings()
  }
})

// ---------------------------------------------------------------------------
// Design v2 — presentation only. The settings, statistics and both click
// handlers are the code above.
// ---------------------------------------------------------------------------
const isDesktop = useIsDesktop()
// The page's PrimeIcons, in the app's icon set
const STAT_ICONS = {
  'pi-users': 'ph-users-three',
  'pi-user-plus': 'ph-user-plus',
  'pi-building': 'ph-buildings',
}
const websiteUrl = computed(() => settings.value?.frontend_url || settings.value?.external_link)
</script>

<template>
  <div class="sp ds-page" :class="{ 'is-desk': isDesktop }">
    <!-- Header -->
    <header class="ds-card sp-hero ds-rise" style="--i: 0">
      <img v-if="logoUrl" :src="logoUrl" :alt="siteName" class="sp-logo" />
      <span v-else class="sp-logo-icon"><i class="ph ph-chats-circle"></i></span>
      <h1 class="sp-name">{{ siteName }}</h1>
      <p v-if="siteDescription" class="sp-desc">{{ siteDescription }}</p>
    </header>

    <!-- Statistics -->
    <section v-if="statistics.length > 0" class="sp-sec" aria-labelledby="sp-stats">
      <h2 id="sp-stats" class="sp-title">{{ t('support.platformStatistics') }}</h2>
      <div class="sp-stats">
        <div
          v-for="(stat, i) in statistics"
          :key="stat.label"
          class="ds-stat sp-stat ds-rise"
          :style="{ '--i': i + 1 }"
        >
          <span class="sp-stat-icon"
            ><i :class="['ph', STAT_ICONS[stat.icon] || 'ph-chart-bar']"></i
          ></span>
          <div class="ds-stat-v sp-stat-v">
            <span class="ds-ltr">{{ stat.value.toLocaleString() }}</span>
          </div>
          <div class="ds-stat-k">{{ stat.label }}</div>
        </div>
      </div>
    </section>

    <!-- Contact -->
    <section class="sp-contacts">
      <div v-if="contactEmail" class="ds-card sp-contact is-link" @click="handleEmailClick">
        <span class="sp-contact-icon"><i class="ph ph-envelope-simple"></i></span>
        <div class="sp-contact-main">
          <h3>{{ t('support.emailSupport') }}</h3>
          <p>{{ t('support.emailSupportDesc') }}</p>
          <a :href="`mailto:${contactEmail}`" class="sp-link"
            ><bdi>{{ contactEmail }}</bdi></a
          >
        </div>
      </div>

      <div
        v-if="settings?.frontend_url || settings?.external_link"
        class="ds-card sp-contact is-link"
        @click="handleVisitWebsite"
      >
        <span class="sp-contact-icon"><i class="ph ph-globe"></i></span>
        <div class="sp-contact-main">
          <h3>{{ t('support.visitWebsite') }}</h3>
          <p>{{ t('support.visitWebsiteDesc') }}</p>
          <a :href="websiteUrl" target="_blank" class="sp-link"
            ><bdi>{{ websiteUrl }}</bdi></a
          >
        </div>
      </div>

      <div v-if="siteAddress" class="ds-card sp-contact">
        <span class="sp-contact-icon"><i class="ph ph-map-pin"></i></span>
        <div class="sp-contact-main">
          <h3>{{ t('support.ourLocation') }}</h3>
          <p class="sp-break" dir="auto">{{ siteAddress }}</p>
        </div>
      </div>

      <div v-if="settings?.tawk_to" class="ds-card sp-contact">
        <span class="sp-contact-icon is-warm"><i class="ph ph-chats-teardrop"></i></span>
        <div class="sp-contact-main">
          <h3>{{ t('support.liveChat') }}</h3>
          <p>{{ t('support.liveChatDesc') }}</p>
        </div>
      </div>
    </section>

    <!-- Announcement -->
    <div
      v-if="settings?.announcement && settings?.announcement_enabled"
      class="ds-banner ds-info sp-announce"
      role="status"
    >
      <i class="ph ph-megaphone"></i>
      <div>
        <div class="ds-banner-title">{{ t('support.announcement') }}</div>
        <div class="ds-banner-text">
          <bdi>{{ settings.announcement }}</bdi>
        </div>
      </div>
    </div>

    <!-- Platform details -->
    <section class="sp-sec" aria-labelledby="sp-details">
      <h2 id="sp-details" class="sp-title">{{ t('support.platformDetails') }}</h2>
      <dl class="ds-card sp-details">
        <div v-if="settings?.currency" class="ds-kv">
          <dt>{{ t('support.baseCurrency') }}</dt>
          <dd>
            <span class="ds-ltr">{{ settings.currency }}</span>
          </dd>
        </div>
        <div v-if="settings?.kyc_enabled !== undefined" class="ds-kv">
          <dt>{{ t('support.kycVerification') }}</dt>
          <dd>
            <span class="ds-pill ds-pill-sm" :class="settings.kyc_enabled ? 'ds-pill-up' : ''">{{
              settings.kyc_enabled ? t('support.enabled') : t('support.disabled')
            }}</span>
          </dd>
        </div>
        <div v-if="settings?.trading_enabled !== undefined" class="ds-kv">
          <dt>{{ t('support.trading') }}</dt>
          <dd>
            <span
              class="ds-pill ds-pill-sm"
              :class="settings.trading_enabled ? 'ds-pill-up' : ''"
              >{{ settings.trading_enabled ? t('support.enabled') : t('support.disabled') }}</span
            >
          </dd>
        </div>
        <div v-if="settings?.withdrawal_fee_value !== undefined" class="ds-kv">
          <dt>{{ t('support.withdrawalFee') }}</dt>
          <dd>
            <span class="ds-ltr"
              >{{ settings.withdrawal_fee_value
              }}{{
                settings.withdrawal_fee_type === 'percentage' ? '%' : ` ${settings.currency}`
              }}</span
            >
          </dd>
        </div>
      </dl>
    </section>

    <!-- Contact line -->
    <p v-if="contactEmail" class="sp-foot">
      {{ t('support.inquiriesText') }}
      <a :href="`mailto:${contactEmail}`" class="sp-link"
        ><bdi>{{ contactEmail }}</bdi></a
      >
    </p>
  </div>
</template>

<style scoped>
/* ======================== App layout ======================== */
.sp {
  display: flex;
  flex-direction: column;
  gap: 22px;
  padding-inline: var(--gutter);
}
.sp-hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 26px 20px;
  text-align: center;
  background:
    radial-gradient(circle at 50% -10%, var(--accent-soft), transparent 65%), var(--bg-raised);
}
.sp-logo {
  height: 56px;
  width: auto;
  margin-bottom: 6px;
}
.sp-logo-icon {
  width: 60px;
  height: 60px;
  display: grid;
  place-items: center;
  margin-bottom: 6px;
  border-radius: 18px;
  background: var(--accent);
  color: var(--on-accent);
  font-size: 30px;
}
.sp-name {
  font-size: 28px;
  font-weight: 650;
  letter-spacing: -0.025em;
  line-height: 1.15;
}
.sp-desc {
  max-width: 52ch;
  font-size: 15px;
  line-height: 1.5;
  color: var(--text-2);
}
.sp-title {
  margin-bottom: 12px;
  font-size: 18px;
  font-weight: 620;
}
.sp-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.sp-stat {
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}
.sp-stat-icon {
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  margin-bottom: 4px;
  border-radius: 10px;
  background: var(--accent-soft);
  color: var(--accent-text);
  font-size: 17px;
}
.sp-stat-v {
  margin: 0;
  font-size: 20px;
}
.sp-contacts {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}
.sp-contacts:empty {
  display: none;
}
.sp-contact {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 16px;
}
.sp-contact.is-link {
  cursor: pointer;
  transition: transform var(--d-press) var(--ease-out);
}
.sp-contact.is-link:active {
  transform: scale(0.985);
}
.sp-contact-icon {
  flex: none;
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: 13px;
  background: var(--accent-soft);
  color: var(--accent-text);
  font-size: 21px;
}
.sp-contact-icon.is-warm {
  background: var(--warn-soft);
  color: var(--warn);
}
.sp-contact-main {
  min-width: 0;
}
.sp-contact-main h3 {
  font-size: 15.5px;
  font-weight: 620;
}
.sp-contact-main p {
  margin-top: 2px;
  font-size: 13px;
  color: var(--text-3);
}
.sp-link {
  display: inline-block;
  margin-top: 6px;
  font-size: 14px;
  font-weight: 600;
  color: var(--accent-text);
  overflow-wrap: anywhere;
  text-decoration: none;
}
.sp-break {
  overflow-wrap: anywhere;
}
.sp-details {
  margin: 0;
  padding: 2px 16px;
}
.sp-foot {
  text-align: center;
  font-size: 13px;
  color: var(--text-3);
}

/* ======================== Website layout ======================== */
.sp.is-desk {
  max-width: 1040px;
  gap: 28px;
  padding-inline: 28px;
}
.sp.is-desk .sp-hero {
  padding: 40px 28px;
}
.sp.is-desk .sp-logo {
  height: 72px;
}
.sp.is-desk .sp-name {
  font-size: 38px;
}
.sp.is-desk .sp-desc {
  font-size: 17px;
}
.sp.is-desk .sp-title {
  font-size: 20px;
}
.sp.is-desk .sp-stats {
  gap: 14px;
}
.sp.is-desk .sp-stat {
  padding: 18px 20px;
}
.sp.is-desk .sp-stat-v {
  font-size: 28px;
}
.sp.is-desk .sp-contacts {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
.sp.is-desk .sp-contact {
  padding: 20px;
}
.sp.is-desk .sp-details {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 32px;
  padding: 4px 20px;
}
.sp.is-desk .sp-details .ds-kv + .ds-kv {
  border-top: 0;
}
.sp.is-desk .sp-details .ds-kv:nth-child(n + 3) {
  border-top: 1px solid var(--line);
}
</style>
