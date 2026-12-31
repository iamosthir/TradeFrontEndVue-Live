// src/axios.js
import axios from 'axios'
import router from './router/index'
import { useAuthStore } from '@/stores/auth'

const instance = axios.create({
  baseURL: 'https://api.aiinnvesting.com/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: false, // TEMPORARY: Disabled due to CORS - enable after backend fixes CORS
})

// Request Interceptor - Add Bearer token if available
instance.interceptors.request.use(
  (config) => {
    const authToken = localStorage.getItem('authToken') || sessionStorage.getItem('authToken')

    // Add Bearer token to Authorization header if token exists
    if (authToken) {
      config.headers.Authorization = `Bearer ${authToken}`
    }

    // Force HTTPS
    if (config.url.startsWith('http://')) {
      config.url = config.url.replace('http://', 'https://')
    }

    return config
  },
  (error) => {
    return Promise.reject(error)
  },
)

// A 401 means the session is over only when the auth middleware sent it. The
// API also answers 401 (wrong current password) and 403 (order refused: low
// margin, trading suspended) for a valid session; those carry the controller's
// own `success: false` / `status` and belong to the page that made the call.
const isSessionExpired = (response) => response?.status === 401 && response.data?.success !== false

// Response Interceptor - Handle authentication errors
instance.interceptors.response.use(
  (response) => {
    // Return the response if the request is successful
    return response
  },
  (error) => {
    if (isSessionExpired(error.response)) {
      console.error('401 Unauthorized error on:', error.config.url)
      // Clear the store too, not only localStorage: while it still says "logged
      // in", the router guard turns /login into /live-trade.
      useAuthStore().clearAuth()
      router.push({ path: '/login' })
    }

    // Return the error if not handled
    return Promise.reject(error)
  },
)

export default instance
