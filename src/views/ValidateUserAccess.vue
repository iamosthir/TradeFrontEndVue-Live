<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { getAuthenticatedLandingRoute } from '@/utils/authenticatedLandingRoute'

const router = useRouter()
const route = useRoute()
const toast = useToast()
const authStore = useAuthStore()

const isValidating = ref(true)
const errorMessage = ref('')

const validateToken = async () => {
  const token = route.params.token

  if (!token) {
    errorMessage.value = 'Token is missing'
    isValidating.value = false
    return
  }

  try {
    // eslint-disable-next-line no-undef
    const resp = await API.post(
      '/check-user',
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    )

    const data = resp.data
    console.log('API Response:', data)

    if (data.success) {
      const userToken = token

      console.log('Clearing any existing auth data...')
      // Clear any existing user session first
      authStore.clearAuth()

      console.log('Storing new user data:', data.data.user)
      console.log('Storing new token:', userToken)

      // Store auth data in Pinia store (which also saves to localStorage)
      authStore.setAuth(data.data.user, userToken)

      toast.add({
        severity: 'success',
        summary: 'Success',
        detail: 'Login successful',
        life: 3000,
      })

      // Use full page redirect instead of router.push to ensure everything is fresh
      setTimeout(() => {
        window.location.href = router.resolve(getAuthenticatedLandingRoute()).href
      }, 1000)
    } else {
      errorMessage.value = 'Token is not valid'
      isValidating.value = false

      toast.add({
        severity: 'warn',
        summary: 'Warning',
        detail: 'Token is not valid',
        life: 5000,
      })
    }
  } catch {
    errorMessage.value = 'Token is not valid'
    isValidating.value = false

    toast.add({
      severity: 'warn',
      summary: 'Warning',
      detail: 'Token is not valid',
      life: 5000,
    })
  }
}

onMounted(() => {
  validateToken()
})

// ---------------------------------------------------------------------------
// Design v2 — presentation only. The /check-user request above is unchanged.
// ---------------------------------------------------------------------------
const { t } = useI18n()

// The error messages above stay as they are; this shows them translated.
const ERROR_KEYS = {
  'Token is missing': 'validateAccess.missing',
  'Token is not valid': 'validateAccess.invalid',
}
const errorText = computed(() => {
  const key = ERROR_KEYS[errorMessage.value]
  return key ? t(key) : errorMessage.value
})
</script>

<template>
  <div class="va">
    <div class="va-glow" aria-hidden="true"></div>

    <Transition name="ds-fade-fast" mode="out-in">
      <!-- Checking the link -->
      <div v-if="isValidating" key="checking" class="va-card" role="status" aria-live="polite">
        <div class="va-mark">
          <span class="va-ring" aria-hidden="true"></span>
          <i class="ph ph-lock-simple" aria-hidden="true"></i>
        </div>
        <h1 class="va-title">{{ t('validateAccess.title') }}</h1>
        <p class="va-text">{{ t('validateAccess.text') }}</p>
        <div class="va-bar" aria-hidden="true"><span></span></div>
      </div>

      <!-- Error State -->
      <div v-else key="failed" class="va-card" role="alert">
        <div class="va-mark is-warn">
          <i class="ph-fill ph-warning" aria-hidden="true"></i>
        </div>
        <h1 class="va-title">{{ t('validateAccess.failedTitle') }}</h1>
        <p class="va-text">{{ errorText }}</p>
        <button
          type="button"
          class="ds-btn ds-btn-primary ds-btn-lg ds-btn-block va-action"
          @click="router.push({ name: 'login' })"
        >
          <span class="ds-btn-label">{{ t('validateAccess.goToLogin') }}</span>
          <i class="ph ph-arrow-right ds-flip-rtl"></i>
        </button>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.va {
  position: relative;
  isolation: isolate;
  min-height: calc(100dvh - var(--ds-shell-top));
  display: grid;
  place-items: center;
  padding: 32px var(--gutter) calc(var(--safe-bottom) + 48px);
}
.va-glow {
  position: absolute;
  z-index: -1;
  inset: 0;
  background: radial-gradient(60% 45% at 50% 38%, var(--accent-soft), transparent 70%);
}
.va-card {
  width: min(400px, 100%);
  padding: 32px 24px 28px;
  border-radius: 28px;
  background: var(--bg-raised);
  border: 1px solid var(--line);
  box-shadow: var(--shadow-float);
  text-align: center;
  animation: ds-rise 560ms var(--ease-out) both;
}
.va-mark {
  position: relative;
  width: 84px;
  height: 84px;
  margin: 0 auto 22px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--accent-soft);
  color: var(--accent-text);
  font-size: 32px;
}
.va-mark.is-warn {
  background: var(--warn-soft);
  color: var(--warn);
  font-size: 36px;
  animation: ds-mark-in 640ms var(--spring) both;
}
/* Ring that turns around the lock while the link is checked */
.va-ring {
  position: absolute;
  inset: -5px;
  border-radius: 50%;
  border: 3px solid transparent;
  border-top-color: var(--accent);
  border-inline-end-color: var(--accent);
  animation: ds-spin 900ms linear infinite;
}
.va-title {
  font-size: 22px;
  font-weight: 650;
  letter-spacing: -0.02em;
}
.va-text {
  margin-top: 6px;
  font-size: 14.5px;
  color: var(--text-2);
  overflow-wrap: anywhere;
}
.va-bar {
  position: relative;
  height: 4px;
  margin-top: 24px;
  border-radius: var(--r-pill);
  background: var(--fill-strong);
  overflow: hidden;
}
.va-bar > span {
  position: absolute;
  inset-block: 0;
  inset-inline-start: 0;
  width: 40%;
  border-radius: inherit;
  background: var(--accent);
  animation: va-indeterminate 1.4s var(--ease-ios) infinite;
}
@keyframes va-indeterminate {
  from {
    transform: translate3d(calc(-100% * var(--dir)), 0, 0);
  }
  to {
    transform: translate3d(calc(250% * var(--dir)), 0, 0);
  }
}
.va-action {
  margin-top: 24px;
}
@media (prefers-reduced-motion: reduce) {
  .va-ring {
    animation-duration: 2.4s;
  }
  .va-bar > span {
    animation: none;
    width: 60%;
  }
}
@media (min-width: 1024px) {
  .va-card {
    padding: 40px 36px 32px;
  }
}
</style>
