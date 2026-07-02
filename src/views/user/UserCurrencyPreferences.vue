<script setup>
import Dropdown from 'primevue/dropdown'
import Button from 'primevue/button'
import RadioButton from 'primevue/radiobutton'
import { ref } from 'vue'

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
</script>

<template>
  <div class="w-full">
    <div class="flex justify-between items-center mb-8">
      <h1 class="text-3xl font-bold">Currency & Regional Preferences</h1>
      <Button
        label="Reset to Defaults"
        @click="resetToDefaults"
        class="p-button-text text-surface-400 hover:text-white"
        icon="pi pi-refresh"
      />
    </div>

    <!-- Currency Settings -->
    <section class="mb-8 p-6 bg-surface-700/50 rounded-lg">
      <h2 class="text-xl font-semibold mb-1">Currency Settings</h2>
      <p class="text-surface-400 text-sm mb-6">
        Choose your preferred currency for displaying prices and account balances.
      </p>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="flex flex-col">
          <label for="currency" class="text-sm font-medium mb-2 text-surface-300">Base Currency</label>
          <Dropdown
            id="currency"
            v-model="preferences.baseCurrency"
            :options="currencies"
            optionLabel="name"
            placeholder="Select Currency"
            class="w-full"
            :pt="{
              root: { class: 'bg-surface-800 border-surface-600' },
              input: { class: 'text-white' },
              trigger: { class: 'text-surface-300' },
            }"
          >
            <template #value="slotProps">
              <div v-if="slotProps.value" class="flex items-center">
                <span class="font-bold mr-2">{{ slotProps.value.symbol }}</span>
                <span>{{ slotProps.value.name }} ({{ slotProps.value.code }})</span>
              </div>
            </template>
            <template #option="slotProps">
              <div class="flex items-center">
                <span class="font-bold mr-2">{{ slotProps.option.symbol }}</span>
                <span>{{ slotProps.option.name }} ({{ slotProps.option.code }})</span>
              </div>
            </template>
          </Dropdown>
        </div>

        <div class="flex flex-col">
          <label class="text-sm font-medium mb-2 text-surface-300">Preview</label>
          <div class="bg-surface-800 border border-surface-600 rounded p-3 flex items-center">
            <div>
              <p class="text-sm text-surface-400">Sample Amount:</p>
              <p class="text-xl font-bold text-white">
                {{ preferences.baseCurrency.symbol }}12,345.67
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Timezone Settings -->
    <section class="mb-8 p-6 bg-surface-700/50 rounded-lg">
      <h2 class="text-xl font-semibold mb-1">Timezone Settings</h2>
      <p class="text-surface-400 text-sm mb-6">
        Set your local timezone for accurate time displays throughout the platform.
      </p>

      <div class="flex flex-col">
        <label for="timezone" class="text-sm font-medium mb-2 text-surface-300">Timezone</label>
        <Dropdown
          id="timezone"
          v-model="preferences.timezone"
          :options="timezones"
          optionLabel="name"
          placeholder="Select Timezone"
          filter
          class="w-full"
          :pt="{
            root: { class: 'bg-surface-800 border-surface-600' },
            input: { class: 'text-white' },
            trigger: { class: 'text-surface-300' },
          }"
        />
      </div>
    </section>

    <!-- Date Format Settings -->
    <section class="mb-8 p-6 bg-surface-700/50 rounded-lg">
      <h2 class="text-xl font-semibold mb-1">Date Format</h2>
      <p class="text-surface-400 text-sm mb-6">
        Choose how dates should be displayed across the platform.
      </p>

      <div class="space-y-3">
        <div
          v-for="format in dateFormats"
          :key="format.value"
          class="flex items-center justify-between p-3 bg-surface-800/50 rounded hover:bg-surface-800 cursor-pointer"
          @click="preferences.dateFormat = format.value"
        >
          <div class="flex items-center">
            <RadioButton
              v-model="preferences.dateFormat"
              :inputId="format.value"
              name="dateFormat"
              :value="format.value"
              class="mr-3"
            />
            <label :for="format.value" class="cursor-pointer">
              <span class="font-medium">{{ format.label }}</span>
            </label>
          </div>
          <span class="text-surface-400 text-sm">Example: {{ format.example }}</span>
        </div>
      </div>
    </section>

    <!-- Number Format Settings -->
    <section class="mb-8 p-6 bg-surface-700/50 rounded-lg">
      <h2 class="text-xl font-semibold mb-1">Number Format</h2>
      <p class="text-surface-400 text-sm mb-6">
        Choose how numbers and decimal points should be displayed.
      </p>

      <div class="space-y-3">
        <div
          v-for="format in numberFormats"
          :key="format.value"
          class="flex items-center p-3 bg-surface-800/50 rounded hover:bg-surface-800 cursor-pointer"
          @click="preferences.numberFormat = format.value"
        >
          <RadioButton
            v-model="preferences.numberFormat"
            :inputId="format.value"
            name="numberFormat"
            :value="format.value"
            class="mr-3"
          />
          <label :for="format.value" class="cursor-pointer">
            <span class="font-medium">{{ format.label }}</span>
          </label>
        </div>
      </div>
    </section>

    <div class="flex justify-end pt-4 border-t border-surface-700">
      <Button
        label="Save Preferences"
        @click="savePreferences"
        class="bg-primary-600 hover:bg-primary-700 text-on-primary font-semibold"
        icon="pi pi-check"
      />
    </div>
  </div>
</template>

<style scoped>
:deep(.p-dropdown) {
  background-color: transparent !important;
}
:deep(.p-dropdown-panel) {
  background-color: #1f2937;
  border-color: #4b5563;
}
:deep(.p-dropdown-item) {
  color: white;
}
:deep(.p-dropdown-item:hover) {
  background-color: #374151;
}
</style>
