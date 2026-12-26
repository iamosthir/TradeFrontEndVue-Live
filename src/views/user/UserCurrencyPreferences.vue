<script setup>
import Dropdown from 'primevue/dropdown'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useIsDesktop } from '@/composables/useBreakpoint'

const preferences = ref({
  baseCurrency: { name: 'US Dollar', code: 'USD', symbol: '$' },
  timezone: { name: '(UTC-05:00) Eastern Time', code: 'America/New_York' },
  dateFormat: 'MM/DD/YYYY',
  numberFormat: 'comma',
})

const currencies = ref([
  { name: 'US Dollar', code: 'USD', symbol: '$' },
  { name: 'Euro', code: 'EUR', symbol: '€' },
  { name: 'British Pound', code: 'GBP', symbol: '£' },
  { name: 'Japanese Yen', code: 'JPY', symbol: '¥' },
  { name: 'Swiss Franc', code: 'CHF', symbol: 'CHF' },
  { name: 'Canadian Dollar', code: 'CAD', symbol: 'C$' },
  { name: 'Australian Dollar', code: 'AUD', symbol: 'A$' },
  { name: 'Chinese Yuan', code: 'CNY', symbol: '¥' },
  { name: 'Indian Rupee', code: 'INR', symbol: '₹' },
])

const timezones = ref([
  { name: '(UTC-12:00) International Date Line West', code: 'Etc/GMT+12' },
  { name: '(UTC-11:00) Coordinated Universal Time-11', code: 'Etc/GMT+11' },
  { name: '(UTC-10:00) Hawaii', code: 'Pacific/Honolulu' },
  { name: '(UTC-09:00) Alaska', code: 'America/Anchorage' },
  { name: '(UTC-08:00) Pacific Time (US & Canada)', code: 'America/Los_Angeles' },
  { name: '(UTC-07:00) Mountain Time (US & Canada)', code: 'America/Denver' },
  { name: '(UTC-06:00) Central Time (US & Canada)', code: 'America/Chicago' },
  { name: '(UTC-05:00) Eastern Time (US & Canada)', code: 'America/New_York' },
  { name: '(UTC-04:00) Atlantic Time (Canada)', code: 'America/Halifax' },
  { name: '(UTC-03:00) Buenos Aires', code: 'America/Argentina/Buenos_Aires' },
  { name: '(UTC+00:00) London', code: 'Europe/London' },
  { name: '(UTC+01:00) Paris, Berlin', code: 'Europe/Paris' },
  { name: '(UTC+02:00) Cairo', code: 'Africa/Cairo' },
  { name: '(UTC+03:00) Moscow', code: 'Europe/Moscow' },
  { name: '(UTC+04:00) Dubai', code: 'Asia/Dubai' },
  { name: '(UTC+05:00) Karachi', code: 'Asia/Karachi' },
  { name: '(UTC+05:30) Mumbai, Kolkata', code: 'Asia/Kolkata' },
  { name: '(UTC+06:00) Dhaka', code: 'Asia/Dhaka' },
  { name: '(UTC+07:00) Bangkok', code: 'Asia/Bangkok' },
  { name: '(UTC+08:00) Singapore, Hong Kong', code: 'Asia/Singapore' },
  { name: '(UTC+09:00) Tokyo', code: 'Asia/Tokyo' },
  { name: '(UTC+10:00) Sydney', code: 'Australia/Sydney' },
  { name: '(UTC+12:00) Auckland', code: 'Pacific/Auckland' },
])

const dateFormats = [
  { label: 'MM/DD/YYYY', value: 'MM/DD/YYYY', example: '12/31/2024' },
  { label: 'DD/MM/YYYY', value: 'DD/MM/YYYY', example: '31/12/2024' },
  { label: 'YYYY-MM-DD', value: 'YYYY-MM-DD', example: '2024-12-31' },
  { label: 'DD MMM YYYY', value: 'DD MMM YYYY', example: '31 Dec 2024' },
]

const numberFormats = [
  { label: 'Comma (1,234,567.89)', value: 'comma' },
  { label: 'Period (1.234.567,89)', value: 'period' },
  { label: 'Space (1 234 567.89)', value: 'space' },
]

const savePreferences = () => {
  console.log('Saving currency preferences:', preferences.value)
  // Add API call logic here
}

const resetToDefaults = () => {
  preferences.value = {
    baseCurrency: { name: 'US Dollar', code: 'USD', symbol: '$' },
    timezone: { name: '(UTC-05:00) Eastern Time', code: 'America/New_York' },
    dateFormat: 'MM/DD/YYYY',
    numberFormat: 'comma',
  }
}

// ---------------------------------------------------------------------------
// Design v2 — presentation only. The preferences, the lists, Save and Reset
// are the functions above.
// ---------------------------------------------------------------------------
const { t, te } = useI18n()
const isDesktop = useIsDesktop()

// "Comma (1,234,567.89)": the name is translated, the sample stays as it is
const numberName = (format) => {
  const key = `userCurrency.numberFormats.${format.value}`
  return te(key) ? t(key) : format.label.replace(/\s*\(.*\)\s*$/, '')
}
const numberSample = (format) => (format.label.match(/\(([^)]*)\)/) || [])[1] || ''
</script>

<template>
  <div class="cp" :class="{ 'is-desk': isDesktop }">
    <header class="cp-head cp-pad">
      <h1 v-if="isDesktop" class="ds-h1">{{ t('userCurrency.title') }}</h1>
      <button type="button" class="ds-btn ds-btn-ghost ds-btn-sm cp-reset" @click="resetToDefaults">
        <i class="ph ph-arrow-counter-clockwise"></i>
        <span class="ds-btn-label">{{ t('userCurrency.reset') }}</span>
      </button>
    </header>

    <!-- Currency -->
    <section class="cp-sec ds-rise" style="--i: 0" aria-labelledby="cp-currency">
      <div class="cp-sec-head cp-pad">
        <span class="cp-sec-icon"><i class="ph ph-currency-circle-dollar"></i></span>
        <div>
          <h2 id="cp-currency" class="cp-sec-title">{{ t('userCurrency.currencyTitle') }}</h2>
          <p class="cp-sec-desc">{{ t('userCurrency.currencyDesc') }}</p>
        </div>
      </div>
      <div class="cp-sec-body cp-pad cp-currency">
        <div class="ds-field">
          <label for="currency" class="ds-field-label">{{ t('userCurrency.baseCurrency') }}</label>
          <Dropdown
            v-model="preferences.baseCurrency"
            input-id="currency"
            :options="currencies"
            option-label="name"
            :placeholder="t('userCurrency.selectCurrency')"
            class="ds-select"
            overlay-class="ds-select-overlay"
          >
            <template #value="slotProps">
              <span v-if="slotProps.value" class="cp-cur">
                <b class="cp-cur-sym">{{ slotProps.value.symbol }}</b>
                <span>{{ slotProps.value.name }} ({{ slotProps.value.code }})</span>
              </span>
              <span v-else>{{ slotProps.placeholder }}</span>
            </template>
            <template #option="slotProps">
              <span class="cp-cur">
                <b class="cp-cur-sym">{{ slotProps.option.symbol }}</b>
                <span>{{ slotProps.option.name }} ({{ slotProps.option.code }})</span>
              </span>
            </template>
          </Dropdown>
        </div>
        <div class="cp-preview">
          <span class="cp-preview-k">{{ t('userCurrency.sampleAmount') }}</span>
          <b class="cp-preview-v"
            ><span class="ds-ltr">{{ preferences.baseCurrency.symbol }}12,345.67</span></b
          >
        </div>
      </div>
    </section>

    <!-- Timezone -->
    <section class="cp-sec ds-rise" style="--i: 1" aria-labelledby="cp-timezone">
      <div class="cp-sec-head cp-pad">
        <span class="cp-sec-icon"><i class="ph ph-globe-hemisphere-west"></i></span>
        <div>
          <h2 id="cp-timezone" class="cp-sec-title">{{ t('userCurrency.timezoneTitle') }}</h2>
          <p class="cp-sec-desc">{{ t('userCurrency.timezoneDesc') }}</p>
        </div>
      </div>
      <div class="cp-sec-body cp-pad">
        <div class="ds-field">
          <label for="timezone" class="ds-field-label">{{ t('userCurrency.timezone') }}</label>
          <Dropdown
            v-model="preferences.timezone"
            input-id="timezone"
            :options="timezones"
            option-label="name"
            :placeholder="t('userCurrency.selectTimezone')"
            filter
            class="ds-select"
            overlay-class="ds-select-overlay"
          />
        </div>
      </div>
    </section>

    <!-- Date format -->
    <section class="cp-sec ds-rise" style="--i: 2" aria-labelledby="cp-date">
      <div class="cp-sec-head cp-pad">
        <span class="cp-sec-icon"><i class="ph ph-calendar-blank"></i></span>
        <div>
          <h2 id="cp-date" class="cp-sec-title">{{ t('userCurrency.dateTitle') }}</h2>
          <p class="cp-sec-desc">{{ t('userCurrency.dateDesc') }}</p>
        </div>
      </div>
      <div class="ds-group cp-options" role="radiogroup" aria-labelledby="cp-date">
        <label
          v-for="format in dateFormats"
          :key="format.value"
          class="ds-row cp-option"
          :class="{ 'is-on': preferences.dateFormat === format.value }"
        >
          <input
            v-model="preferences.dateFormat"
            type="radio"
            name="dateFormat"
            class="cp-radio-input"
            :value="format.value"
          />
          <span class="cp-radio" aria-hidden="true"></span>
          <span class="ds-row-main">
            <span class="ds-row-title cp-block"
              ><span class="ds-ltr">{{ format.label }}</span></span
            >
            <span class="ds-row-sub cp-block"
              >{{ t('userCurrency.example') }}
              <span class="ds-ltr">{{ format.example }}</span></span
            >
          </span>
        </label>
      </div>
    </section>

    <!-- Number format -->
    <section class="cp-sec ds-rise" style="--i: 3" aria-labelledby="cp-number">
      <div class="cp-sec-head cp-pad">
        <span class="cp-sec-icon"><i class="ph ph-hash"></i></span>
        <div>
          <h2 id="cp-number" class="cp-sec-title">{{ t('userCurrency.numberTitle') }}</h2>
          <p class="cp-sec-desc">{{ t('userCurrency.numberDesc') }}</p>
        </div>
      </div>
      <div class="ds-group cp-options" role="radiogroup" aria-labelledby="cp-number">
        <label
          v-for="format in numberFormats"
          :key="format.value"
          class="ds-row cp-option"
          :class="{ 'is-on': preferences.numberFormat === format.value }"
        >
          <input
            v-model="preferences.numberFormat"
            type="radio"
            name="numberFormat"
            class="cp-radio-input"
            :value="format.value"
          />
          <span class="cp-radio" aria-hidden="true"></span>
          <span class="ds-row-main ds-row-title">{{ numberName(format) }}</span>
          <span class="cp-sample ds-ltr">{{ numberSample(format) }}</span>
        </label>
      </div>
    </section>

    <div class="cp-actions cp-pad">
      <button type="button" class="ds-btn ds-btn-primary ds-btn-lg" @click="savePreferences">
        <i class="ph ph-check"></i>
        <span class="ds-btn-label">{{ t('userCurrency.save') }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
/* ======================== App layout ======================== */
.cp {
  display: flex;
  flex-direction: column;
  gap: 22px;
  padding-top: 8px;
}
.cp-pad {
  padding-inline: var(--gutter);
}
.cp-head {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  margin-bottom: -10px;
}
.cp-reset {
  color: var(--text-2);
}

.cp-sec-head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 12px;
}
.cp-sec-icon {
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
.cp-sec-title {
  font-size: 15.5px;
  font-weight: 620;
  line-height: 1.3;
}
.cp-sec-desc {
  margin-top: 2px;
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--text-3);
}
.cp-sec-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* Currency */
.cp-cur {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.cp-cur-sym {
  min-width: 26px;
  font-weight: 700;
}
.cp-preview {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border-radius: var(--r-tile);
  border: 1px dashed var(--line-strong);
}
.cp-preview-k {
  font-size: 13px;
  color: var(--text-3);
}
.cp-preview-v {
  font-size: 20px;
  font-weight: 650;
  letter-spacing: -0.02em;
}

/* Radio rows */
.cp-option {
  cursor: pointer;
}
.cp-radio-input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
.cp-radio {
  flex: none;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2px solid var(--line-strong);
  transition:
    border-color var(--d-fast) ease,
    border-width var(--d-fast) ease;
}
.cp-option.is-on .cp-radio {
  border: 7px solid var(--accent);
}
.cp-option:has(.cp-radio-input:focus-visible) .cp-radio {
  box-shadow: 0 0 0 4px var(--accent-softer);
}
.ds-row + .ds-row.cp-option::before {
  inset-inline-start: 50px;
}
.cp-block {
  display: block;
}
.cp-sample {
  flex: none;
  font-family: var(--font-mono, ui-monospace, monospace);
  font-size: 13.5px;
  color: var(--text-2);
}

.cp-actions {
  display: grid;
}

/* ======================== Website layout ======================== */
.cp.is-desk {
  padding-top: 0;
  gap: 14px;
}
.cp.is-desk .cp-pad {
  padding-inline: 0;
}
.cp.is-desk .cp-head {
  justify-content: space-between;
  margin-bottom: 6px;
}
/* Each section is a card */
.cp.is-desk .cp-sec {
  padding: 18px 20px 20px;
  border-radius: var(--r-card);
  background: var(--bg-raised);
  border: 1px solid var(--line);
  box-shadow: var(--shadow-card);
}
html:not(.dark) .cp.is-desk .cp-sec {
  border-color: rgb(16 20 28 / 0.05);
}
.cp.is-desk .cp-sec-head {
  margin-bottom: 16px;
}
.cp.is-desk .cp-currency {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: end;
  gap: 16px;
}
.cp.is-desk .cp-preview {
  min-height: 52px;
}
.cp.is-desk .ds-group.cp-options {
  margin: 0;
  box-shadow: none;
  border: 1px solid var(--line);
}
.cp.is-desk .cp-actions {
  display: flex;
  justify-content: flex-end;
}
</style>
