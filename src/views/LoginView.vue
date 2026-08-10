<script setup>
import { ref, watch, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Password from 'primevue/password'
import Dropdown from 'primevue/dropdown'
import Calendar from 'primevue/calendar'
import CountryCodes from '@/data/CountryCodes.json'
import { useSiteSettingsStore } from '@/stores/siteSettings'
import { useBrandLogo } from '@/composables/useBrandLogo'
import { getAuthenticatedLandingRoute } from '@/utils/authenticatedLandingRoute'
// --- State ---
const router = useRouter()
const route = useRoute()
const toast = useToast()
const authStore = useAuthStore()
const { t } = useI18n()

// Which form is shown is driven by the URL: /login vs /register. This keeps a
// single component/design for both pages while giving each its own address.
const showRegister = computed(() => route.name === 'register')

// Loading states
const isLoggingIn = ref(false)
const isRegistering = ref(false)
const siteSettingsStore = useSiteSettingsStore()
// Get site name and logo from settings
const siteName = computed(() => siteSettingsStore.siteName)
const siteDescription = computed(() => siteSettingsStore.siteDescription)
const { logoSrc: logoUrl } = useBrandLogo()
const loginBgStyle = computed(() => {
  const bg = siteSettingsStore.loginBackground
  return bg
    ? {
        backgroundImage: `url('${bg}')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }
    : {}
})
// --- Form Data Refs ---

const loginData = ref({
  email: '',
  password: '',
  rememberMe: false,
})

const registerData = ref({
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  phoneNumber: '', // Just the number part
  phoneCountry: CountryCodes.find((country) => country.code === 'TR'), // Default to Turkey
  gender: null,
  dob: null,
  country: CountryCodes.find((country) => country.code === 'TR'), // Default to Turkey
  password: '',
  confirmPassword: '',
})

// Validation errors
const loginErrors = ref({})
const registerErrors = ref({})

// --- Dropdown Options ---

const genderOptions = ref([
  { name: t('auth.male'), code: 'male' },
  { name: t('auth.female'), code: 'female' },
])

// Dynamic countries from JSON file
const countryOptions = ref(CountryCodes)

// --- Phone Number Handling ---
// Watch for changes in phone country or phone number and concatenate them
watch(
  [() => registerData.value.phoneCountry, () => registerData.value.phoneNumber],
  ([phoneCountry, phoneNumber]) => {
    if (phoneCountry && phoneNumber) {
      registerData.value.phone = `${phoneCountry.dial_code}${phoneNumber}`
    } else if (phoneCountry && !phoneNumber) {
      registerData.value.phone = phoneCountry.dial_code
    } else if (!phoneCountry && phoneNumber) {
      registerData.value.phone = phoneNumber
    } else {
      registerData.value.phone = ''
    }
  },
  { immediate: true },
)

// --- Form Handlers ---

const handleLogin = async () => {
  loginErrors.value = {}
  isLoggingIn.value = true

  try {
    // eslint-disable-next-line no-undef
    const resp = await API.post('/login', {
      email: loginData.value.email,
      password: loginData.value.password,
    })

    const data = resp.data

    if (data.success) {
      // Store auth data in Pinia store (which also saves to localStorage)
      authStore.setAuth(data.data.user, data.data.token)

      toast.add({
        severity: 'success',
        summary: t('auth.success'),
        detail: data.message || t('auth.loginSuccessful'),
        life: 10000,
      })

      router.push(getAuthenticatedLandingRoute())
    } else {
      toast.add({
        severity: 'error',
        summary: t('auth.error'),
        detail: data.message || t('auth.loginFailed'),
        life: 10000,
      })
    }
  } catch (error) {
    if (error.response && error.response.data) {
      const errorData = error.response.data

      // Check for validation errors
      if (errorData.errors) {
        loginErrors.value = errorData.errors
      } else if (errorData.message) {
        toast.add({
          severity: 'error',
          summary: t('auth.error'),
          detail: errorData.message,
          life: 10000,
        })
      }
    } else {
      toast.add({
        severity: 'error',
        summary: t('auth.error'),
        detail: t('auth.errorOccurred'),
        life: 10000,
      })
    }
  } finally {
    isLoggingIn.value = false
  }
}

const handleRegister = async () => {
  registerErrors.value = {}

  if (registerData.value.password !== registerData.value.confirmPassword) {
    toast.add({
      severity: 'error',
      summary: t('auth.error'),
      detail: t('auth.passwordsDoNotMatch'),
      life: 10000,
    })
    return
  }

  isRegistering.value = true

  try {
    // Format date of birth
    let dobFormatted = null
    if (registerData.value.dob) {
      const date = new Date(registerData.value.dob)
      dobFormatted = date.toISOString().split('T')[0]
    }

    // eslint-disable-next-line no-undef
    const resp = await API.post('/register', {
      name: registerData.value.firstName,
      l_name: registerData.value.lastName,
      email: registerData.value.email,
      password: registerData.value.password,
      password_confirmation: registerData.value.confirmPassword,
      phone: registerData.value.phone,
      country: registerData.value.country?.code || registerData.value.country,
      gender: registerData.value.gender?.code || registerData.value.gender,
      dob: dobFormatted,
    })

    const data = resp.data

    if (data.success) {
      // Store auth data in Pinia store (which also saves to localStorage)
      authStore.setAuth(data.data.user, data.data.token)

      toast.add({
        severity: 'success',
        summary: t('auth.success'),
        detail: data.message || t('auth.registrationSuccessful'),
        life: 10000,
      })

      router.push(getAuthenticatedLandingRoute())
    } else {
      toast.add({
        severity: 'error',
        summary: t('auth.error'),
        detail: data.message || t('auth.registrationFailed'),
        life: 10000,
      })
    }
  } catch (error) {
    if (error.response && error.response.data) {
      const errorData = error.response.data

      // Check for validation errors
      if (errorData.errors) {
        registerErrors.value = errorData.errors
      } else if (errorData.message) {
        toast.add({
          severity: 'error',
          summary: t('auth.error'),
          detail: errorData.message,
          life: 10000,
        })
      }
    } else {
      toast.add({
        severity: 'error',
        summary: t('auth.error'),
        detail: t('auth.errorOccurred'),
        life: 10000,
      })
    }
  } finally {
    isRegistering.value = false
  }
}

// Helper function to check if field has error
const hasError = (errors, field) => {
  return errors && errors[field] && errors[field].length > 0
}

// Helper function to get error message
const getErrorMessage = (errors, field) => {
  return errors && errors[field] ? errors[field][0] : ''
}

// --- IP-based Country Detection ---
const detectUserCountry = async () => {
  try {
    // Use geojs.io for geolocation detection (free, HTTPS, CORS-enabled, no API key needed)
    const response = await fetch('https://get.geojs.io/v1/ip/country.json')
    const data = await response.json()

    if (data.country) {
      // Find the matching country in CountryCodes using the 2-letter country code
      const detectedCountry = CountryCodes.find((country) => country.code === data.country)

      if (detectedCountry) {
        // Set both phone country and country to detected location
        registerData.value.phoneCountry = detectedCountry
        registerData.value.country = detectedCountry
      }
    }
  } catch (error) {
    // Silently fail and keep Turkey as default
    console.warn('Could not detect user location, using default (Turkey):', error)
  }
}

// Detect user's country on component mount
onMounted(() => {
  detectUserCountry()
})
</script>

<template>
  <div class="min-h-screen flex items-center justify-center p-4 auth_page_bg" :style="loginBgStyle">
    <div class="login-glass max-w-2xl w-full text-white rounded-2xl overflow-hidden">
      <!-- Logo Section -->
      <div class="p-8 text-center">
        <div class="flex flex-col items-center justify-center mb-4">
          <img v-if="logoUrl" :src="logoUrl" :alt="siteName" class="h-20 mb-3" />
          <h1 class="text-2xl font-bold text-white">{{ siteName }}</h1>
          <p v-if="siteDescription" class="text-sm text-surface-400 mt-1">{{ siteDescription }}</p>
        </div>
      </div>

      <!-- Form Section -->
      <div class="p-6 sm:p-8">
        <!-- Login Form -->
        <form v-if="!showRegister" @submit.prevent="handleLogin" class="space-y-6">
          <!-- Login Header -->
          <div class="text-center mb-6">
            <h2 class="text-2xl font-bold text-white mb-2">{{ $t('auth.loginTitle') }}</h2>
            <p class="text-surface-400 text-sm">{{ $t('auth.loginSubtitle') }}</p>
          </div>

          <div class="space-y-4">
            <div>
              <InputText
                id="login-email"
                v-model="loginData.email"
                type="text"
                autocomplete="username"
                class="w-full"
                :class="{ 'border-red-500': hasError(loginErrors, 'email') }"
                :placeholder="$t('auth.accountIdOrEmail')"
              />
              <small v-if="hasError(loginErrors, 'email')" class="text-red-400">
                {{ getErrorMessage(loginErrors, 'email') }}
              </small>
            </div>

            <div>
              <Password
                id="login-password"
                v-model="loginData.password"
                class="w-full"
                :inputClass="hasError(loginErrors, 'password') ? 'w-full border-red-500' : 'w-full'"
                :placeholder="$t('auth.password')"
                :toggleMask="true"
                :feedback="false"
              />
              <small v-if="hasError(loginErrors, 'password')" class="text-red-400">
                {{ getErrorMessage(loginErrors, 'password') }}
              </small>
            </div>
          </div>

          <div class="flex items-center justify-between">
            <div class="flex items-center">
              <Checkbox id="remember-me" v-model="loginData.rememberMe" :binary="true" />
              <label for="remember-me" class="ml-2 text-sm text-surface-300">{{
                $t('auth.rememberMe')
              }}</label>
            </div>
            <a href="#" class="text-sm text-primary-400 hover:text-primary-300 transition-colors">
              {{ $t('auth.forgotPassword') }}
            </a>
          </div>

          <Button
            type="submit"
            :label="$t('auth.signIn')"
            :loading="isLoggingIn"
            class="w-full bg-primary-600 hover:bg-primary-700 border-primary-600"
          />

          <div class="text-center pt-2">
            <p class="text-sm text-surface-400">
              {{ $t('auth.dontHaveAccount') }}
              <router-link
                :to="{ name: 'register' }"
                class="text-primary-400 hover:text-primary-300 font-semibold transition-colors"
              >
                {{ $t('auth.createOne') }}
              </router-link>
            </p>
          </div>
        </form>

        <!-- Registration Form -->
        <form v-if="showRegister" @submit.prevent="handleRegister" class="space-y-6">
          <!-- Register Header -->
          <div class="text-center mb-6">
            <h2 class="text-2xl font-bold text-white mb-2">{{ $t('auth.registerTitle') }}</h2>
            <p class="text-surface-400 text-sm">{{ $t('auth.registerSubtitle') }}</p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <InputText
                id="reg-firstname"
                v-model="registerData.firstName"
                class="w-full"
                :class="{ 'border-red-500': hasError(registerErrors, 'name') }"
                :placeholder="$t('auth.firstName')"
              />
              <small v-if="hasError(registerErrors, 'name')" class="text-red-400">
                {{ getErrorMessage(registerErrors, 'name') }}
              </small>
            </div>
            <div>
              <InputText
                id="reg-lastname"
                v-model="registerData.lastName"
                class="w-full"
                :class="{ 'border-red-500': hasError(registerErrors, 'l_name') }"
                :placeholder="$t('auth.lastName')"
              />
              <small v-if="hasError(registerErrors, 'l_name')" class="text-red-400">
                {{ getErrorMessage(registerErrors, 'l_name') }}
              </small>
            </div>
          </div>

          <div>
            <InputText
              id="reg-email"
              v-model="registerData.email"
              type="email"
              class="w-full"
              :class="{ 'border-red-500': hasError(registerErrors, 'email') }"
              :placeholder="$t('auth.email')"
            />
            <small v-if="hasError(registerErrors, 'email')" class="text-red-400">
              {{ getErrorMessage(registerErrors, 'email') }}
            </small>
          </div>

          <div>
            <label class="block text-sm font-medium text-surface-300 mb-2">{{
              $t('auth.phoneNumber')
            }}</label>
            <div class="flex gap-2">
              <!-- Country Code Dropdown -->
              <div class="w-1/3">
                <Dropdown
                  id="reg-phone-country"
                  v-model="registerData.phoneCountry"
                  :options="countryOptions"
                  optionLabel="dial_code"
                  placeholder="ISD"
                  class="w-full"
                  :class="{ 'border-red-500': hasError(registerErrors, 'phone') }"
                  filter
                  filterBy="name,dial_code"
                >
                  <template #value="{ value, placeholder }">
                    <span v-if="value" class="text-sm">{{ value.dial_code }}</span>
                    <span v-else class="text-surface-400">{{ placeholder }}</span>
                  </template>
                  <template #option="{ option }">
                    <div class="flex items-center gap-2">
                      <span class="font-medium">{{ option.dial_code }}</span>
                      <span class="text-sm text-surface-500">{{ option.name }}</span>
                    </div>
                  </template>
                </Dropdown>
              </div>
              <!-- Phone Number Input -->
              <div class="flex-1">
                <InputText
                  id="reg-phone-number"
                  v-model="registerData.phoneNumber"
                  class="w-full"
                  :class="{ 'border-red-500': hasError(registerErrors, 'phone') }"
                  :placeholder="$t('auth.enterPhoneNumber')"
                  type="tel"
                />
              </div>
            </div>
            <!-- Display full phone number -->
            <div v-if="registerData.phone" class="mt-1 text-xs text-surface-400">
              {{ $t('auth.fullNumber') }} {{ registerData.phone }}
            </div>
            <small v-if="hasError(registerErrors, 'phone')" class="text-red-400">
              {{ getErrorMessage(registerErrors, 'phone') }}
            </small>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Dropdown
                id="reg-gender"
                v-model="registerData.gender"
                :options="genderOptions"
                optionLabel="name"
                :placeholder="$t('auth.selectGender')"
                class="w-full"
                :class="{ 'border-red-500': hasError(registerErrors, 'gender') }"
              />
              <small v-if="hasError(registerErrors, 'gender')" class="text-red-400">
                {{ getErrorMessage(registerErrors, 'gender') }}
              </small>
            </div>
            <div>
              <Calendar
                id="reg-dob"
                v-model="registerData.dob"
                class="w-full"
                :class="{ 'border-red-500': hasError(registerErrors, 'dob') }"
                :placeholder="$t('auth.dateOfBirth')"
                dateFormat="mm/dd/yy"
                :touchUI="true"
              />
              <small v-if="hasError(registerErrors, 'dob')" class="text-red-400">
                {{ getErrorMessage(registerErrors, 'dob') }}
              </small>
            </div>
          </div>

          <div>
            <Dropdown
              id="reg-country"
              v-model="registerData.country"
              :options="countryOptions"
              optionLabel="name"
              :placeholder="$t('auth.selectCountry')"
              class="w-full"
              :class="{ 'border-red-500': hasError(registerErrors, 'country') }"
              filter
            />
            <small v-if="hasError(registerErrors, 'country')" class="text-red-400">
              {{ getErrorMessage(registerErrors, 'country') }}
            </small>
          </div>

          <div>
            <Password
              id="reg-password"
              v-model="registerData.password"
              class="w-full"
              :inputClass="
                hasError(registerErrors, 'password') ? 'w-full border-red-500' : 'w-full'
              "
              :placeholder="$t('auth.password')"
              :toggleMask="true"
              :feedback="false"
            />
            <small v-if="hasError(registerErrors, 'password')" class="text-red-400">
              {{ getErrorMessage(registerErrors, 'password') }}
            </small>
          </div>

          <div>
            <Password
              id="reg-confirm-password"
              v-model="registerData.confirmPassword"
              class="w-full"
              :inputClass="
                hasError(registerErrors, 'password_confirmation')
                  ? 'w-full border-red-500'
                  : 'w-full'
              "
              :placeholder="$t('auth.confirmPassword')"
              :toggleMask="true"
              :feedback="false"
            />
            <small v-if="hasError(registerErrors, 'password_confirmation')" class="text-red-400">
              {{ getErrorMessage(registerErrors, 'password_confirmation') }}
            </small>
          </div>

          <Button
            type="submit"
            :label="$t('auth.register')"
            :loading="isRegistering"
            class="w-full bg-primary-600 hover:bg-primary-700 border-primary-600"
          />

          <div class="text-center pt-2">
            <p class="text-sm text-surface-400">
              {{ $t('auth.alreadyHaveAccount') }}
              <router-link
                :to="{ name: 'login' }"
                class="text-primary-400 hover:text-primary-300 font-semibold transition-colors"
              >
                {{ $t('auth.signIn') }}
              </router-link>
            </p>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<style src="../css/auth.css" scoped></style>
