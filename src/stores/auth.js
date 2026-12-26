import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { useTradeDashboardStore } from './tradeDashboard'
import { usePlansStore } from './plans'
import { closeSymbolPriceWebSocket } from '@/utils/symbolPriceWebSocket'
import { closeOrderEventsEcho } from '@/utils/orderEventsEcho'
import API from '@/ClientApi'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const token = ref(null)

  // Computed property to check if user is logged in
  const isLoggedIn = computed(() => !!token.value && !!user.value)

  // Fetch user profile from API
  const fetchUserProfile = async () => {
    try {
      const resp = await API.get('/profile')
      const data = resp.data

      if (data.success && data.data && data.data.user) {
        // Update user data in store and localStorage
        user.value = data.data.user
        localStorage.setItem('user', JSON.stringify(data.data.user))
        return true
      } else {
        console.error('Failed to fetch user profile')
        return false
      }
    } catch (error) {
      console.error('Error fetching user profile:', error)
      return false
    }
  }

  // Initialize from localStorage
  const initializeAuth = async () => {
    const storedToken = localStorage.getItem('authToken')
    const storedUser = localStorage.getItem('user')

    if (storedToken) {
      token.value = storedToken
    }

    if (storedUser) {
      try {
        user.value = JSON.parse(storedUser)
      } catch (error) {
        console.error('Error parsing stored user data:', error)
        user.value = null
      }
    }

    // If user is logged in, fetch fresh profile data
    if (token.value) {
      await fetchUserProfile()
    }
  }

  // Set user and token
  const setAuth = (userData, authToken) => {
    user.value = userData
    token.value = authToken
    localStorage.setItem('authToken', authToken)
    localStorage.setItem('user', JSON.stringify(userData))
  }

  // Clear auth data
  const clearAuth = () => {
    user.value = null
    token.value = null
    localStorage.removeItem('authToken')
    localStorage.removeItem('user')
    sessionStorage.removeItem('authToken')

    // Close WebSocket connection
    closeSymbolPriceWebSocket()

    // Drop the order-events subscription so the next user to log in on this
    // browser doesn't inherit the previous user's channel.
    closeOrderEventsEcho()

    // Reset trade dashboard store on logout
    const tradeDashboardStore = useTradeDashboardStore()
    tradeDashboardStore.resetStore()

    // Forget the kept plan lists (the user's applications and AI plans)
    usePlansStore().clear()

    console.log('Auth cleared and trade dashboard reset')
  }

  // Get user's full name
  const getUserName = computed(() => {
    if (!user.value) return ''
    return `${user.value.name || ''} ${user.value.l_name || ''}`.trim()
  })

  // Account tier set in the admin panel (Gold, VIP, …), or null.
  const clientType = computed(() => user.value?.client_type ?? null)

  return {
    user,
    token,
    isLoggedIn,
    getUserName,
    clientType,
    initializeAuth,
    setAuth,
    clearAuth,
    fetchUserProfile,
  }
})
