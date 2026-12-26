<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import DsSwitch from '@/components/v2/DsSwitch.vue'
import { useIsDesktop } from '@/composables/useBreakpoint'

const notificationSettings = ref({
  trading: {
    email: true,
    push: true,
    sms: false,
  },
  account: {
    email: true,
    push: true,
    sms: true,
  },
  marketing: {
    email: false,
    push: false,
    sms: false,
  },
  security: {
    email: true,
    push: true,
    sms: true,
  },
  updates: {
    email: true,
    push: false,
    sms: false,
  },
})

const saveSettings = () => {
  console.log('Saving notification settings:', notificationSettings.value)
  // Add API call logic here
}

const disableAll = () => {
  Object.keys(notificationSettings.value).forEach((category) => {
    notificationSettings.value[category] = {
      email: false,
      push: false,
      sms: false,
    }
  })
}

const enableAll = () => {
  Object.keys(notificationSettings.value).forEach((category) => {
    notificationSettings.value[category] = {
      email: true,
      push: true,
      sms: true,
    }
  })
}

// ---------------------------------------------------------------------------
// Design v2 — presentation only. The settings, Enable all, Disable all and
// Save are the functions above.
// ---------------------------------------------------------------------------
const { t } = useI18n()
const isDesktop = useIsDesktop()

// The categories and channels, in the order the page always listed them
const CATEGORIES = [
  { key: 'trading', icon: 'ph-chart-line-up' },
  { key: 'account', icon: 'ph-user' },
  { key: 'security', icon: 'ph-shield-check' },
  { key: 'marketing', icon: 'ph-megaphone' },
  { key: 'updates', icon: 'ph-arrows-clockwise' },
]
const CHANNELS = [
  { key: 'email', icon: 'ph-envelope-simple' },
  { key: 'push', icon: 'ph-bell' },
  { key: 'sms', icon: 'ph-device-mobile' },
]
const categoryTitle = (key) => t(`userNotifications.categories.${key}.title`)
</script>

<template>
  <div class="nt" :class="{ 'is-desk': isDesktop }">
    <header class="nt-head nt-pad">
      <div class="nt-head-text">
        <h1 v-if="isDesktop" class="ds-h1">{{ t('user.notifications') }}</h1>
        <p class="nt-sub">{{ t('userNotifications.description') }}</p>
      </div>
      <div class="nt-bulk">
        <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" @click="enableAll">
          <i class="ph ph-bell-ringing"></i>
          <span class="ds-btn-label">{{ t('userNotifications.enableAll') }}</span>
        </button>
        <button type="button" class="ds-btn ds-btn-ghost ds-btn-sm nt-off" @click="disableAll">
          <i class="ph ph-bell-slash"></i>
          <span class="ds-btn-label">{{ t('userNotifications.disableAll') }}</span>
        </button>
      </div>
    </header>

    <div class="nt-cats">
      <section
        v-for="(cat, i) in CATEGORIES"
        :key="cat.key"
        class="nt-cat ds-rise"
        :style="{ '--i': i }"
        :aria-labelledby="`nt-${cat.key}`"
      >
        <div class="nt-cat-head nt-pad">
          <span class="nt-cat-icon"><i :class="['ph', cat.icon]"></i></span>
          <div class="nt-cat-text">
            <h2 :id="`nt-${cat.key}`" class="nt-cat-title">{{ categoryTitle(cat.key) }}</h2>
            <p class="nt-cat-desc">{{ t(`userNotifications.categories.${cat.key}.desc`) }}</p>
          </div>
        </div>
        <div class="ds-group nt-channels">
          <div v-for="ch in CHANNELS" :key="ch.key" class="ds-row nt-row">
            <span class="ds-row-icon"><i :class="['ph', ch.icon]"></i></span>
            <span class="ds-row-main ds-row-title">{{ t(`userNotifications.${ch.key}`) }}</span>
            <DsSwitch
              v-model="notificationSettings[cat.key][ch.key]"
              :label="`${categoryTitle(cat.key)}: ${t(`userNotifications.${ch.key}`)}`"
            />
          </div>
        </div>
      </section>
    </div>

    <div class="nt-actions nt-pad">
      <button type="button" class="ds-btn ds-btn-primary ds-btn-lg" @click="saveSettings">
        <i class="ph ph-check"></i>
        <span class="ds-btn-label">{{ t('userNotifications.save') }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
/* ======================== App layout ======================== */
.nt {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding-top: 8px;
}
.nt-pad {
  padding-inline: var(--gutter);
}
.nt-head {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.nt-sub {
  font-size: 13px;
  line-height: 1.45;
  color: var(--text-2);
}
.nt-bulk {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.nt-off {
  color: var(--down);
}

.nt-cats {
  display: flex;
  flex-direction: column;
  gap: 22px;
}
.nt-cat-head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 10px;
}
.nt-cat-icon {
  flex: none;
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 11px;
  background: var(--accent-soft);
  color: var(--accent-text);
  font-size: 19px;
}
.nt-cat-text {
  min-width: 0;
}
.nt-cat-title {
  font-size: 15.5px;
  font-weight: 620;
  line-height: 1.3;
}
.nt-cat-desc {
  margin-top: 2px;
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--text-3);
}
.nt-row {
  min-height: 52px;
}
.nt-actions {
  display: grid;
  padding-top: 4px;
}

/* ======================== Website layout ======================== */
.nt.is-desk {
  padding-top: 0;
  gap: 20px;
}
.nt.is-desk .nt-pad {
  padding-inline: 0;
}
.nt.is-desk .nt-head {
  flex-direction: row;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
}
.nt.is-desk .nt-sub {
  margin-top: 4px;
  font-size: 14px;
}
.nt.is-desk .nt-bulk {
  flex: none;
}
.nt.is-desk .nt-cats {
  gap: 14px;
}
/* Each category is a card with its three channels side by side */
.nt.is-desk .nt-cat {
  padding: 18px 20px 20px;
  border-radius: var(--r-card);
  background: var(--bg-raised);
  border: 1px solid var(--line);
  box-shadow: var(--shadow-card);
}
html:not(.dark) .nt.is-desk .nt-cat {
  border-color: rgb(16 20 28 / 0.05);
}
.nt.is-desk .nt-cat-head {
  margin-bottom: 14px;
}
.nt.is-desk .ds-group.nt-channels {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
  overflow: visible;
  background: none;
  border: 0;
  box-shadow: none;
}
.nt.is-desk .nt-row {
  border-radius: 14px;
  border: 1px solid var(--line);
}
.nt.is-desk .nt-row::before {
  display: none;
}
.nt.is-desk .nt-actions {
  display: flex;
  justify-content: flex-end;
}
</style>
