// src/axios.js
import axios from 'axios'
import router from './router/index'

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

// Response Interceptor - Handle authentication errors
instance.interceptors.response.use(
  (response) => {
    // Return the response if the request is successful
    return response
  },
  (error) => {
    if (error.response) {
      // Handle 401 Unauthorized - redirect to login
      if (error.response.status === 401) {
        console.error('401 Unauthorized error on:', error.config.url)
        console.error('Response:', error.response.data)
        console.log('Clearing localStorage and redirecting to login...')
        localStorage.removeItem('authToken')
        localStorage.removeItem('user')
        sessionStorage.removeItem('authToken')
        router.push({ path: '/login' })
      }
      // Handle 403 Forbidden - redirect to login
      else if (error.response.status === 403) {
        console.error('403 Forbidden error on:', error.config.url)
        console.log('Clearing localStorage and redirecting to login...')
        localStorage.removeItem('authToken')
        localStorage.removeItem('user')
        sessionStorage.removeItem('authToken')
        router.push({ path: '/login' })
      }
    }

    // Return the error if not handled
    return Promise.reject(error)
  },
)

export default instance
