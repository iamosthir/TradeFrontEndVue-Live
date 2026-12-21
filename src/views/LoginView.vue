<script setup>
import { ref, watch, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import Dropdown from 'primevue/dropdown'
import CountryCodes from '@/data/CountryCodes.json'
import { useSiteSettingsStore } from '@/stores/siteSettings'
import { useBrandLogo } from '@/composables/useBrandLogo'
import { getAuthenticatedLandingRoute } from '@/utils/authenticatedLandingRoute'
import DsSeg from '@/components/v2/DsSeg.vue'
import DsSwitch from '@/components/v2/DsSwitch.vue'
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

// ---------------------------------------------------------------------------
// Design v2 — everything below is presentation only. The two requests above
// (/login, /register), their payloads and their error handling are unchanged.
// ---------------------------------------------------------------------------

// The Sign in / Register switch drives the URL, like the old links did.
const mode = computed({
  get: () => (showRegister.value ? 'register' : 'login'),
  set: (value) => router.push({ name: value }),
})
const modeOptions = computed(() => [
  { value: 'login', label: t('auth.signIn') },
  { value: 'register', label: t('auth.register') },
])
const formTransition = ref('ds-slide-next')
watch(showRegister, (isRegister) => {
  formTransition.value = isRegister ? 'ds-slide-next' : 'ds-slide-prev'
})

// Registration is shown in two steps. It is still a single /register request,
// sent from the last step; "Next" only changes what is on screen.
const REGISTER_STEPS = 2
const regStep = ref(1)
const stepTransition = ref('ds-slide-next')
const goToStep = (step) => {
  if (step === regStep.value) return
  stepTransition.value = step > regStep.value ? 'ds-slide-next' : 'ds-slide-prev'
  regStep.value = step
}
const onRegisterSubmit = () => (regStep.value === 1 ? goToStep(2) : handleRegister())

// When the server rejects a field, open the step that holds it.
const STEP_ONE_FIELDS = ['name', 'l_name', 'email', 'phone', 'country']
const STEP_TWO_FIELDS = ['gender', 'dob', 'password', 'password_confirmation']
watch(registerErrors, (errors) => {
  if (STEP_ONE_FIELDS.some((field) => hasError(errors, field))) goToStep(1)
  else if (STEP_TWO_FIELDS.some((field) => hasError(errors, field))) goToStep(2)
})

// Show / hide password buttons
const showLoginPassword = ref(false)
const showRegPassword = ref(false)
const showRegConfirm = ref(false)

// Inline hint while typing; the check that blocks sending is in handleRegister.
const passwordsMismatch = computed(
  () =>
    !!registerData.value.confirmPassword &&
    registerData.value.password !== registerData.value.confirmPassword,
)

const hasBackgroundImage = computed(() => !!siteSettingsStore.loginBackground)
const brandLetter = computed(() => (siteName.value || '').trim().charAt(0).toUpperCase())
</script>

<template>
  <div class="au" :class="{ 'has-image': hasBackgroundImage }">
    <div class="au-hero" :style="loginBgStyle" aria-hidden="true"></div>

    <div class="au-intro-wrap">
      <div class="au-brand">
        <img v-if="logoUrl" :src="logoUrl" :alt="siteName" class="au-logo" />
        <span v-else class="ds-brand-mark" aria-hidden="true">{{ brandLetter }}</span>
        <span class="au-brand-text">
          <span class="au-brand-name">{{ siteName }}</span>
          <span v-if="siteDescription" class="au-brand-desc">{{ siteDescription }}</span>
        </span>
      </div>
      <Transition name="ds-fade-fast" mode="out-in">
        <div :key="mode" class="au-intro">
          <h1 class="au-title">
            {{ showRegister ? $t('auth.registerTitle') : $t('auth.loginTitle') }}
          </h1>
          <p class="au-sub">
            {{ showRegister ? $t('auth.registerSubtitle') : $t('auth.loginSubtitle') }}
          </p>
        </div>
      </Transition>
    </div>

    <div class="au-card">
      <DsSeg v-model="mode" :options="modeOptions" size="lg" />

      <div class="ds-swap-area au-forms">
        <Transition :name="formTransition">
          <!-- Login Form -->
          <form v-if="!showRegister" key="login" class="ds-stack-16" @submit.prevent="handleLogin">
            <div class="ds-field">
              <label class="ds-field-label" for="login-email">{{
                $t('auth.accountIdOrEmail')
              }}</label>
              <div class="ds-input-wrap" :class="{ 'is-invalid': hasError(loginErrors, 'email') }">
                <i class="ph ph-user"></i>
                <input
                  id="login-email"
                  v-model="loginData.email"
                  type="text"
                  class="ds-input"
                  autocomplete="username"
                />
              </div>
              <p v-if="hasError(loginErrors, 'email')" class="ds-field-error">
                <i class="ph ph-warning-circle"></i>{{ getErrorMessage(loginErrors, 'email') }}
              </p>
            </div>

            <div class="ds-field">
              <label class="ds-field-label" for="login-password">{{ $t('auth.password') }}</label>
              <div
                class="ds-input-wrap"
                :class="{ 'is-invalid': hasError(loginErrors, 'password') }"
              >
                <i class="ph ph-lock-simple"></i>
                <input
                  id="login-password"
                  v-model="loginData.password"
                  :type="showLoginPassword ? 'text' : 'password'"
                  class="ds-input"
                  autocomplete="current-password"
                />
                <button
                  type="button"
                  class="ds-icon-btn ds-sm"
                  :aria-label="
                    showLoginPassword ? $t('auth.hidePassword') : $t('auth.showPassword')
                  "
                  :aria-pressed="showLoginPassword"
                  @click="showLoginPassword = !showLoginPassword"
                >
                  <i :class="['ph', showLoginPassword ? 'ph-eye-slash' : 'ph-eye']"></i>
                </button>
              </div>
              <p v-if="hasError(loginErrors, 'password')" class="ds-field-error">
                <i class="ph ph-warning-circle"></i>{{ getErrorMessage(loginErrors, 'password') }}
              </p>
            </div>

            <div class="au-row">
              <DsSwitch id="remember-me" v-model="loginData.rememberMe" />
              <label for="remember-me" class="au-row-label">{{ $t('auth.rememberMe') }}</label>
              <a href="#" class="ds-link-btn au-forgot">{{ $t('auth.forgotPassword') }}</a>
            </div>

            <button
              type="submit"
              class="ds-btn ds-btn-primary ds-btn-lg ds-btn-block"
              :class="{ 'is-loading': isLoggingIn }"
              :disabled="isLoggingIn"
              :aria-busy="isLoggingIn"
            >
              <span class="ds-btn-label">{{ $t('auth.signIn') }}</span>
            </button>

            <p class="au-switch">
              {{ $t('auth.dontHaveAccount') }}
              <router-link :to="{ name: 'register' }" class="ds-link-btn">{{
                $t('auth.createOne')
              }}</router-link>
            </p>
          </form>

          <!-- Registration Form -->
          <form v-else key="register" @submit.prevent="onRegisterSubmit">
            <div class="au-steps">
              <div class="ds-progress" aria-hidden="true">
                <span :style="{ '--v': regStep / REGISTER_STEPS }"></span>
              </div>
              <span class="au-step-label">{{
                $t('auth.stepOf', { current: regStep, total: REGISTER_STEPS })
              }}</span>
            </div>

            <div class="ds-swap-area">
              <Transition :name="stepTransition">
                <!-- Step 1: who you are -->
                <div v-if="regStep === 1" key="step-1" class="ds-stack-16">
                  <div class="ds-grid-2">
                    <div class="ds-field">
                      <label class="ds-field-label" for="reg-firstname">{{
                        $t('auth.firstName')
                      }}</label>
                      <div
                        class="ds-input-wrap"
                        :class="{ 'is-invalid': hasError(registerErrors, 'name') }"
                      >
                        <input
                          id="reg-firstname"
                          v-model="registerData.firstName"
                          class="ds-input"
                          autocomplete="given-name"
                        />
                      </div>
                      <p v-if="hasError(registerErrors, 'name')" class="ds-field-error">
                        <i class="ph ph-warning-circle"></i
                        >{{ getErrorMessage(registerErrors, 'name') }}
                      </p>
                    </div>
                    <div class="ds-field">
                      <label class="ds-field-label" for="reg-lastname">{{
                        $t('auth.lastName')
                      }}</label>
                      <div
                        class="ds-input-wrap"
                        :class="{ 'is-invalid': hasError(registerErrors, 'l_name') }"
                      >
                        <input
                          id="reg-lastname"
                          v-model="registerData.lastName"
                          class="ds-input"
                          autocomplete="family-name"
                        />
                      </div>
                      <p v-if="hasError(registerErrors, 'l_name')" class="ds-field-error">
                        <i class="ph ph-warning-circle"></i
                        >{{ getErrorMessage(registerErrors, 'l_name') }}
                      </p>
                    </div>
                  </div>

                  <div class="ds-field">
                    <label class="ds-field-label" for="reg-email">{{ $t('auth.email') }}</label>
                    <div
                      class="ds-input-wrap"
                      :class="{ 'is-invalid': hasError(registerErrors, 'email') }"
                    >
                      <i class="ph ph-envelope-simple"></i>
                      <input
                        id="reg-email"
                        v-model="registerData.email"
                        type="email"
                        class="ds-input"
                        autocomplete="email"
                      />
                    </div>
                    <p v-if="hasError(registerErrors, 'email')" class="ds-field-error">
                      <i class="ph ph-warning-circle"></i
                      >{{ getErrorMessage(registerErrors, 'email') }}
                    </p>
                  </div>

                  <div class="ds-field">
                    <label class="ds-field-label" for="reg-phone-number">{{
                      $t('auth.phoneNumber')
                    }}</label>
                    <div
                      class="ds-input-wrap au-phone"
                      :class="{ 'is-invalid': hasError(registerErrors, 'phone') }"
                    >
                      <!-- Country Code Dropdown -->
                      <Dropdown
                        id="reg-phone-country"
                        v-model="registerData.phoneCountry"
                        :options="countryOptions"
                        optionLabel="dial_code"
                        placeholder="ISD"
                        class="ds-select au-code"
                        overlay-class="ds-select-overlay"
                        :aria-label="$t('auth.countryCode')"
                        :filter-placeholder="$t('common.search')"
                        filter
                        :filter-fields="['name', 'dial_code']"
                      >
                        <template #value="{ value, placeholder }">
                          <span v-if="value" class="ds-ltr">{{ value.dial_code }}</span>
                          <span v-else class="ds-t-3">{{ placeholder }}</span>
                        </template>
                        <template #option="{ option }">
                          <div class="au-option">
                            <span class="au-option-code ds-ltr">{{ option.dial_code }}</span>
                            <span class="au-option-name">{{ option.name }}</span>
                          </div>
                        </template>
                      </Dropdown>
                      <!-- Phone Number Input -->
                      <input
                        id="reg-phone-number"
                        v-model="registerData.phoneNumber"
                        class="ds-input ds-ltr"
                        :placeholder="$t('auth.enterPhoneNumber')"
                        type="tel"
                        autocomplete="tel-national"
                      />
                    </div>
                    <!-- Display full phone number -->
                    <p v-if="registerData.phone" class="ds-field-help">
                      {{ $t('auth.fullNumber') }}
                      <span class="ds-ltr">{{ registerData.phone }}</span>
                    </p>
                    <p v-if="hasError(registerErrors, 'phone')" class="ds-field-error">
                      <i class="ph ph-warning-circle"></i
                      >{{ getErrorMessage(registerErrors, 'phone') }}
                    </p>
                  </div>

                  <div class="ds-field">
                    <span id="reg-country-label" class="ds-field-label">{{
                      $t('auth.country')
                    }}</span>
                    <Dropdown
                      id="reg-country"
                      v-model="registerData.country"
                      :options="countryOptions"
                      optionLabel="name"
                      :placeholder="$t('auth.selectCountry')"
                      class="ds-select"
                      :class="{ 'is-invalid': hasError(registerErrors, 'country') }"
                      overlay-class="ds-select-overlay"
                      aria-labelledby="reg-country-label"
                      :filter-placeholder="$t('common.search')"
                      filter
                    />
                    <p v-if="hasError(registerErrors, 'country')" class="ds-field-error">
                      <i class="ph ph-warning-circle"></i
                      >{{ getErrorMessage(registerErrors, 'country') }}
                    </p>
                  </div>

                  <button type="submit" class="ds-btn ds-btn-primary ds-btn-lg ds-btn-block">
                    <span class="ds-btn-label">{{ $t('userKYC.next') }}</span>
                    <i class="ph ph-arrow-right ds-flip-rtl"></i>
                  </button>
                </div>

                <!-- Step 2: date of birth and password -->
                <div v-else key="step-2" class="ds-stack-16">
                  <div class="ds-grid-2 au-pair">
                    <div class="ds-field">
                      <span id="reg-gender-label" class="ds-field-label">{{
                        $t('auth.gender')
                      }}</span>
                      <Dropdown
                        id="reg-gender"
                        v-model="registerData.gender"
                        :options="genderOptions"
                        optionLabel="name"
                        :placeholder="$t('auth.selectGender')"
                        class="ds-select"
                        :class="{ 'is-invalid': hasError(registerErrors, 'gender') }"
                        overlay-class="ds-select-overlay"
                        aria-labelledby="reg-gender-label"
                      />
                      <p v-if="hasError(registerErrors, 'gender')" class="ds-field-error">
                        <i class="ph ph-warning-circle"></i
                        >{{ getErrorMessage(registerErrors, 'gender') }}
                      </p>
                    </div>
                    <div class="ds-field">
                      <label class="ds-field-label" for="reg-dob">{{
                        $t('auth.dateOfBirth')
                      }}</label>
                      <div
                        class="ds-input-wrap"
                        :class="{ 'is-invalid': hasError(registerErrors, 'dob') }"
                      >
                        <input
                          id="reg-dob"
                          v-model="registerData.dob"
                          type="date"
                          class="ds-input ds-ltr"
                          autocomplete="bday"
                        />
                      </div>
                      <p v-if="hasError(registerErrors, 'dob')" class="ds-field-error">
                        <i class="ph ph-warning-circle"></i
                        >{{ getErrorMessage(registerErrors, 'dob') }}
                      </p>
                    </div>
                  </div>

                  <div class="ds-field">
                    <label class="ds-field-label" for="reg-password">{{
                      $t('auth.password')
                    }}</label>
                    <div
                      class="ds-input-wrap"
                      :class="{ 'is-invalid': hasError(registerErrors, 'password') }"
                    >
                      <i class="ph ph-lock-simple"></i>
                      <input
                        id="reg-password"
                        v-model="registerData.password"
                        :type="showRegPassword ? 'text' : 'password'"
                        class="ds-input"
                        autocomplete="new-password"
                      />
                      <button
                        type="button"
                        class="ds-icon-btn ds-sm"
                        :aria-label="
                          showRegPassword ? $t('auth.hidePassword') : $t('auth.showPassword')
                        "
                        :aria-pressed="showRegPassword"
                        @click="showRegPassword = !showRegPassword"
                      >
                        <i :class="['ph', showRegPassword ? 'ph-eye-slash' : 'ph-eye']"></i>
                      </button>
                    </div>
                    <p v-if="hasError(registerErrors, 'password')" class="ds-field-error">
                      <i class="ph ph-warning-circle"></i
                      >{{ getErrorMessage(registerErrors, 'password') }}
                    </p>
                  </div>

                  <div class="ds-field">
                    <label class="ds-field-label" for="reg-confirm-password">{{
                      $t('auth.confirmPassword')
                    }}</label>
                    <div
                      class="ds-input-wrap"
                      :class="{
                        'is-invalid':
                          passwordsMismatch || hasError(registerErrors, 'password_confirmation'),
                      }"
                    >
                      <i class="ph ph-lock-simple"></i>
                      <input
                        id="reg-confirm-password"
                        v-model="registerData.confirmPassword"
                        :type="showRegConfirm ? 'text' : 'password'"
                        class="ds-input"
                        autocomplete="new-password"
                      />
                      <button
                        type="button"
                        class="ds-icon-btn ds-sm"
                        :aria-label="
                          showRegConfirm ? $t('auth.hidePassword') : $t('auth.showPassword')
                        "
                        :aria-pressed="showRegConfirm"
                        @click="showRegConfirm = !showRegConfirm"
                      >
                        <i :class="['ph', showRegConfirm ? 'ph-eye-slash' : 'ph-eye']"></i>
                      </button>
                    </div>
                    <p
                      v-if="hasError(registerErrors, 'password_confirmation')"
                      class="ds-field-error"
                    >
                      <i class="ph ph-warning-circle"></i
                      >{{ getErrorMessage(registerErrors, 'password_confirmation') }}
                    </p>
                    <p v-else-if="passwordsMismatch" class="ds-field-error">
                      <i class="ph ph-warning-circle"></i>{{ $t('auth.passwordsDoNotMatch') }}
                    </p>
                  </div>

                  <div class="ds-grid-2">
                    <button
                      type="button"
                      class="ds-btn ds-btn-secondary ds-btn-lg"
                      @click="goToStep(1)"
                    >
                      <i class="ph ph-arrow-left ds-flip-rtl"></i>
                      <span class="ds-btn-label">{{ $t('shell.back') }}</span>
                    </button>
                    <button
                      type="submit"
                      class="ds-btn ds-btn-primary ds-btn-lg"
                      :class="{ 'is-loading': isRegistering }"
                      :disabled="isRegistering"
                      :aria-busy="isRegistering"
                    >
                      <span class="ds-btn-label">{{ $t('auth.register') }}</span>
                    </button>
                  </div>
                </div>
              </Transition>
            </div>

            <p class="au-switch">
              {{ $t('auth.alreadyHaveAccount') }}
              <router-link :to="{ name: 'login' }" class="ds-link-btn">{{
                $t('auth.signIn')
              }}</router-link>
            </p>
          </form>
        </Transition>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ---- Layout: app (stacked) ---- */
.au {
  position: relative;
  isolation: isolate;
  min-height: calc(100dvh - var(--ds-shell-top));
  display: flex;
  flex-direction: column;
  padding: 16px var(--gutter) calc(var(--safe-bottom) + 28px);
}
.au-hero {
  position: absolute;
  z-index: -1;
  inset: 0 0 auto;
  height: 46%;
  overflow: hidden;
  background: radial-gradient(90% 70% at 80% 10%, var(--accent-soft), transparent 70%), var(--bg);
}
/* Admin login background: fades into the page below it */
.au.has-image .au-hero {
  -webkit-mask-image: linear-gradient(to bottom, #000 55%, transparent);
  mask-image: linear-gradient(to bottom, #000 55%, transparent);
  opacity: 0.9;
}
.au-intro-wrap {
  margin-top: auto;
  padding: 24px 4px 22px;
  animation: ds-rise 640ms var(--ease-out) both;
}
.au-brand {
  display: none;
}
.au-title {
  font-size: 34px;
  line-height: 1.15;
  font-weight: 650;
  letter-spacing: -0.025em;
}
.au-sub {
  margin-top: 8px;
  font-size: 15px;
  color: var(--text-2);
}
.au-card {
  position: relative;
  padding: 20px;
  border-radius: 28px;
  background: var(--bg-raised);
  border: 1px solid var(--line);
  box-shadow: var(--shadow-float);
  animation: ds-rise 720ms var(--ease-out) 120ms both;
}
.au-forms {
  margin-top: 22px;
}

/* ---- Form details ---- */
.au-row {
  display: flex;
  align-items: center;
  gap: 10px;
}
.au-row-label {
  flex: 1;
  font-size: 13.5px;
  color: var(--text-2);
  cursor: pointer;
}
.au-forgot {
  font-size: 13.5px;
}
.au-switch {
  text-align: center;
  font-size: 13.5px;
  color: var(--text-3);
}
.au-switch .ds-link-btn {
  font-size: 13.5px;
  font-weight: 600;
}
form > .au-switch {
  margin-top: 16px;
}
.au-steps {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 18px;
}
.au-steps .ds-progress {
  flex: 1;
}
.au-step-label {
  font-size: 12.5px;
  font-weight: 550;
  color: var(--text-3);
  white-space: nowrap;
}
.au-phone {
  padding-inline-start: 12px;
}
.au-phone :deep(.au-code) {
  padding-inline-end: 8px;
  margin-inline-end: 2px;
  border-inline-end: 1px solid var(--line-strong) !important;
  border-radius: 0;
}
.au-option {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.au-option-code {
  min-width: 52px;
  font-weight: 600;
}
.au-option-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--text-2);
}
input[type='date'].ds-input {
  min-width: 0;
}
/* Small phones: the date field needs the full width to show dd/mm/yyyy */
@media (max-width: 419.98px) {
  .au-pair {
    grid-template-columns: minmax(0, 1fr);
    row-gap: 16px;
  }
}

/* ---- Layout: website (split screen) ---- */
@media (min-width: 1024px) {
  .au {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(420px, 460px);
    align-items: center;
    gap: 64px;
    min-height: calc(100vh - var(--ds-shell-top));
    padding: 48px max(48px, 7vw);
  }
  .au-hero {
    inset: 0 auto 0 0;
    width: 62%;
    height: auto;
    background: radial-gradient(80% 60% at 30% 40%, var(--accent-soft), transparent 70%), var(--bg);
  }
  [dir='rtl'] .au-hero {
    inset: 0 0 0 auto;
  }
  .au.has-image .au-hero {
    opacity: 1;
    -webkit-mask-image: linear-gradient(to right, #000 72%, transparent);
    mask-image: linear-gradient(to right, #000 72%, transparent);
  }
  [dir='rtl'] .au.has-image .au-hero {
    -webkit-mask-image: linear-gradient(to left, #000 72%, transparent);
    mask-image: linear-gradient(to left, #000 72%, transparent);
  }
  /* Dark wash over a photo so the headline stays readable */
  .au.has-image .au-hero::after {
    content: '';
    position: absolute;
    inset: 0;
    background: rgb(6 8 12 / 0.5);
  }
  .au.has-image .au-intro-wrap {
    color: #f4f6fa;
  }
  .au.has-image .au-sub,
  .au.has-image .au-brand-desc {
    color: rgb(244 246 250 / 0.78);
  }
  .au-intro-wrap {
    grid-column: 1;
    margin: 0;
    padding: 0;
  }
  .au-brand {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 36px;
  }
  .au-logo {
    height: 44px;
    width: auto;
    max-width: 200px;
    object-fit: contain;
  }
  .au-brand-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .au-brand-name {
    font-size: 17px;
    font-weight: 650;
    letter-spacing: -0.01em;
  }
  .au-brand-desc {
    font-size: 13.5px;
    color: var(--text-3);
  }
  .au-title {
    max-width: 12ch;
    font-size: 54px;
    line-height: 1.05;
    letter-spacing: -0.035em;
  }
  .au-sub {
    max-width: 44ch;
    font-size: 17px;
  }
  .au-card {
    grid-column: 2;
    padding: 28px;
  }
}
</style>
