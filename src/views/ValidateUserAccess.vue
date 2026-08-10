<script setup>
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useToast } from 'primevue/usetoast'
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
</script>

<template>
  <div
    class="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-surface-900 via-surface-800 to-surface-900"
  >
    <div class="max-w-md w-full">
      <div v-if="isValidating" class="text-center">
        <!-- Loading Animation -->
        <div class="mb-8">
          <div class="relative inline-block">
            <!-- Outer rotating ring -->
            <div
              class="w-24 h-24 border-4 border-primary-500/30 border-t-primary-500 rounded-full animate-spin"
            ></div>
            <!-- Inner pulsing circle -->
            <div class="absolute inset-0 flex items-center justify-center">
              <div class="w-16 h-16 bg-primary-500/20 rounded-full animate-pulse"></div>
            </div>
            <!-- Center icon -->
            <div class="absolute inset-0 flex items-center justify-center">
              <i class="pi pi-lock text-primary-400 text-2xl"></i>
            </div>
          </div>
        </div>

        <!-- Loading Text -->
        <div class="space-y-4">
          <h2 class="text-3xl font-bold text-white">
            Logging In
            <span class="inline-flex">
              <span class="animate-pulse delay-0">.</span>
              <span class="animate-pulse delay-100">.</span>
              <span class="animate-pulse delay-200">.</span>
            </span>
          </h2>
          <p class="text-surface-400 text-lg">Please wait while we validate your access</p>
        </div>

        <!-- Progress bar -->
        <div class="mt-8 w-full bg-surface-700 rounded-full h-2 overflow-hidden">
          <div
            class="h-full bg-gradient-to-r from-primary-500 to-primary-500 rounded-full animate-progress"
          ></div>
        </div>
      </div>

      <!-- Error State -->
      <div v-else class="text-center bg-surface-800 rounded-xl p-8 shadow-2xl">
        <div class="mb-6">
          <div
            class="w-20 h-20 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto"
          >
            <i class="pi pi-exclamation-triangle text-yellow-500 text-4xl"></i>
          </div>
        </div>
        <h2 class="text-2xl font-bold text-white mb-4">Validation Failed</h2>
        <p class="text-surface-400 mb-6">{{ errorMessage }}</p>
        <button
          @click="router.push({ name: 'login' })"
          class="px-6 py-3 bg-primary-600 hover:bg-primary-700 text-on-primary rounded-lg transition-colors"
        >
          Go to Login
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
@keyframes progress {
  0% {
    width: 0%;
  }
  100% {
    width: 100%;
  }
}

.animate-progress {
  animation: progress 2s ease-in-out infinite;
}

.delay-0 {
  animation-delay: 0s;
}

.delay-100 {
  animation-delay: 0.1s;
}

.delay-200 {
  animation-delay: 0.2s;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}
</style>
