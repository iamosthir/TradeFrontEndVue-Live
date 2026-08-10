<script setup>
import InputText from 'primevue/inputtext'
import Textarea from 'primevue/textarea'
import Button from 'primevue/button'
import Dropdown from 'primevue/dropdown'
import Message from 'primevue/message'
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useI18n } from 'vue-i18n'
import moment from 'moment'
import CountryCodes from '@/data/CountryCodes.json'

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
</script>

<template>
  <div class="w-full">
    <div class="flex justify-between items-center mb-6">
      <div class="flex items-center gap-3">
        <h1 class="text-3xl font-bold">{{ $t('userSettings.title') }}</h1>
        <!-- Account Status Indicator -->
        <span
          v-if="isActive"
          class="flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full bg-green-500/20 text-green-400"
        >
          <i class="pi pi-check-circle"></i>
          {{ $t('common.active') }}
        </span>
      </div>
    </div>

    <!-- Alert Messages -->
    <div class="space-y-3 mb-6">
      <!-- Suspended Account Alert -->
      <Message v-if="isSuspended" severity="error" :closable="false">
        <div class="flex items-center gap-2">
          <i class="pi pi-exclamation-triangle text-lg"></i>
          <span class="font-semibold">{{ $t('userSettings.accountSuspended') }}</span>
        </div>
        <p class="text-sm mt-1">{{ $t('userSettings.accountSuspendedDesc') }}</p>
      </Message>

      <!-- No Trade Permission Alert -->
      <!-- <Message v-if="!hasTradePermission" severity="warn" :closable="false">
        <div class="flex items-center gap-2">
          <i class="pi pi-info-circle text-lg"></i>
          <span class="font-semibold">{{ $t('userSettings.noTradePermission') }}</span>
        </div>
        <p class="text-sm mt-1">
          {{ $t('userSettings.noTradePermissionDesc') }}
        </p>
      </Message> -->
    </div>

    <!-- Personal Information Section -->
    <section class="mb-8 p-6 bg-surface-700/50 rounded-lg">
      <h2 class="text-xl font-semibold mb-1">{{ $t('userSettings.personalInfo') }}</h2>
      <p class="text-surface-400 text-sm mb-6">
        {{ $t('userSettings.personalInfoDesc') }}
      </p>
      <div class="mb-4 p-3 bg-primary-900/20 border border-primary-500/50 rounded">
        <div class="flex items-start">
          <i class="pi pi-info-circle text-primary-400 mr-3 mt-1"></i>
          <div class="text-sm text-surface-300">
            <p class="font-medium">{{ $t('userSettings.profileInformation') }}</p>
            <p class="text-surface-400">
              {{ $t('userSettings.readOnlyNote') }}
            </p>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- First Name -->
        <div class="flex flex-col">
          <label for="first-name" class="text-sm font-medium mb-2 text-surface-300">
            {{ $t('userSettings.firstName') }}
          </label>
          <InputText
            id="first-name"
            v-model="profile.firstName"
            class="bg-surface-800 border-surface-600 text-white"
            :placeholder="$t('userSettings.enterFirstName')"
            readonly
          />
        </div>

        <!-- Last Name -->
        <div class="flex flex-col">
          <label for="last-name" class="text-sm font-medium mb-2 text-surface-300">
            {{ $t('userSettings.lastName') }}
          </label>
          <InputText
            id="last-name"
            v-model="profile.lastName"
            class="bg-surface-800 border-surface-600 text-white"
            :placeholder="$t('userSettings.enterLastName')"
            readonly
          />
        </div>

        <!-- Email -->
        <div class="flex flex-col">
          <label for="email" class="text-sm font-medium mb-2 text-surface-300">
            {{ $t('userSettings.email') }}
          </label>
          <InputText
            id="email"
            v-model="profile.email"
            type="email"
            class="bg-surface-800 border-surface-600 text-white"
            :placeholder="$t('userSettings.enterEmailAddress')"
            readonly
          />
        </div>

        <!-- Phone Number -->
        <div class="flex flex-col">
          <label for="phone" class="text-sm font-medium mb-2 text-surface-300">
            {{ $t('userSettings.phoneNumber') }}
          </label>
          <InputText
            id="phone"
            v-model="profile.phone"
            class="bg-surface-800 border-surface-600 text-white"
            :placeholder="$t('userSettings.enterPhoneNumber')"
            readonly
          />
        </div>

        <!-- Country -->
        <div class="flex flex-col md:col-span-2">
          <label for="country" class="text-sm font-medium mb-2 text-surface-300">
            {{ t('userSettings.country') }}
          </label>
          <Dropdown
            id="country"
            v-model="profile.country"
            :options="countries"
            optionLabel="name"
            optionValue="name"
            :placeholder="$t('userSettings.selectCountry')"
            filter
            :filterPlaceholder="$t('userSettings.searchCountries')"
            class="w-full"
            disabled
            :pt="{
              root: { class: 'bg-surface-800 border-surface-600' },
              input: { class: 'text-white' },
              trigger: { class: 'text-surface-300' },
              filterInput: { class: 'bg-surface-700 text-white border-surface-600' },
            }"
          />
        </div>

        <!-- Address -->
        <div class="flex flex-col md:col-span-2">
          <label for="address" class="text-sm font-medium mb-2 text-surface-300">
            {{ $t('userSettings.address') }}
          </label>
          <Textarea
            id="address"
            v-model="profile.address"
            rows="4"
            class="bg-surface-800 border-surface-600 text-white"
            :placeholder="$t('userSettings.enterAddress')"
            readonly
            :pt="{
              root: { class: 'w-full' },
            }"
          />
        </div>
      </div>
    </section>

    <!-- Footer Information -->
    <div
      class="flex justify-between items-center text-sm text-surface-400 pt-4 border-t border-surface-700"
    >
      <p v-if="accountCreatedDate">{{ $t('user.accountCreated') }} {{ accountCreatedDate }}</p>
      <p v-else>{{ $t('user.accountCreatedNotAvailable') }}</p>
      <div class="flex space-x-4">
        <Button
          :label="$t('userSettings.changePassword')"
          @click="$router.push('/user/security')"
          class="bg-primary-600 hover:bg-primary-700 text-on-primary font-semibold"
          icon="pi pi-key"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Themeable so fields follow light/dark mode instead of a fixed dark gray. */
:deep(.p-inputtext) {
  background-color: rgb(var(--color-surface-800)) !important;
  width: 100%;
}

:deep(.p-textarea) {
  background-color: rgb(var(--color-surface-800)) !important;
  width: 100%;
}

:deep(.p-dropdown) {
  background-color: rgb(var(--color-surface-800)) !important;
}
</style>
