import { ref, computed, watch } from 'vue'
import { defineStore } from 'pinia'

const STORAGE_KEY = 'siteSettings'

const applyDocumentMeta = (s) => {
  if (!s || typeof document === 'undefined') return

  const title = s.meta_title || s.website_name || s.site_name
  if (title) document.title = title

  const setMeta = (selector, attr, value) => {
    if (!value) return
    let el = document.querySelector(selector)
    if (!el) {
      el = document.createElement('meta')
      const [, key, val] = selector.match(/\[(.+?)="(.+?)"\]/) || []
      if (key && val) el.setAttribute(key, val)
      document.head.appendChild(el)
    }
    el.setAttribute(attr, value)
  }

  setMeta('meta[name="description"]', 'content', s.meta_description)
  setMeta('meta[name="keywords"]', 'content', s.meta_keywords)
  setMeta('meta[name="robots"]', 'content', s.robots_meta)
  setMeta('meta[property="og:title"]', 'content', s.og_title)
  setMeta('meta[property="og:description"]', 'content', s.og_description)
  setMeta('meta[property="og:image"]', 'content', s.og_image)
  setMeta('meta[name="twitter:card"]', 'content', s.twitter_card)
  setMeta('meta[name="twitter:site"]', 'content', s.twitter_handle)

  if (s.canonical_url) {
    let link = document.querySelector('link[rel="canonical"]')
    if (!link) {
      link = document.createElement('link')
      link.setAttribute('rel', 'canonical')
      document.head.appendChild(link)
    }
    link.setAttribute('href', s.canonical_url)
  }

  if (s.favicon) {
    let icon = document.querySelector('link[rel="icon"]')
    if (!icon) {
      icon = document.createElement('link')
      icon.setAttribute('rel', 'icon')
      document.head.appendChild(icon)
    }
    icon.setAttribute('href', s.favicon)
  }
}

export const useSiteSettingsStore = defineStore('siteSettings', () => {
  const settings = ref(null)
  const isInitialized = ref(false)
  const isLoading = ref(false)

  // Identity
  const siteName = computed(
    () => settings.value?.website_name || settings.value?.site_name || 'Trading Platform',
  )
  const siteDescription = computed(
    () => settings.value?.website_description || settings.value?.description || '',
  )
  const logo = computed(() => settings.value?.logo || '')
  // Dark-mode logo (uploaded separately in admin). API key may be `logo_dark`
  // or the resolved `logo_dark_url`; accept either.
  const logoDark = computed(
    () => settings.value?.logo_dark || settings.value?.logo_dark_url || '',
  )
  const favicon = computed(() => settings.value?.favicon || '')
  const loginBackground = computed(() => settings.value?.login_background || '')
  const contactEmail = computed(() => settings.value?.contact_email || '')
  const frontendUrl = computed(() => settings.value?.frontend_url || '')
  const announcement = computed(() => settings.value?.announcement || '')
  const announcementEnabled = computed(() => !!settings.value?.announcement_enabled)
  const tradingEnabled = computed(() => settings.value?.trading_enabled !== false)
  const kycEnabled = computed(() => !!settings.value?.kyc_enabled)
  const lowBalanceWarning = computed(() => Number(settings.value?.low_balance_warning) || 0)

  // Currency — new API returns ISO code (e.g. "USD")
  const currencyCode = computed(
    () => settings.value?.currency || settings.value?.s_currency || 'USD',
  )
  const currency = currencyCode

  // Withdrawal fee
  const withdrawalFee = computed(() => ({
    type: settings.value?.withdrawal_fee_type || 'percentage',
    value: Number(settings.value?.withdrawal_fee_value) || 0,
  }))

  // SEO / social
  const seo = computed(() => ({
    metaTitle: settings.value?.meta_title || '',
    metaDescription: settings.value?.meta_description || '',
    metaKeywords: settings.value?.meta_keywords || '',
    canonicalUrl: settings.value?.canonical_url || '',
    robotsMeta: settings.value?.robots_meta || '',
    sitemapUrl: settings.value?.sitemap_url || '',
    ogTitle: settings.value?.og_title || '',
    ogDescription: settings.value?.og_description || '',
    ogImage: settings.value?.og_image || '',
    twitterHandle: settings.value?.twitter_handle || '',
    twitterCard: settings.value?.twitter_card || '',
    googleAnalyticsId: settings.value?.google_analytics_id || '',
    googleTagManagerId: settings.value?.google_tag_manager_id || '',
    googleSearchConsole: settings.value?.google_search_console || '',
    bingVerification: settings.value?.bing_verification || '',
  }))

  // Apply document-level side effects whenever settings change
  watch(
    settings,
    (s) => {
      applyDocumentMeta(s)
      if (s) {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
        } catch (e) {
          console.warn('Could not persist site settings:', e)
        }
      }
    },
    { deep: true },
  )

  const fetchSiteSettings = async () => {
    if (isLoading.value) return

    isLoading.value = true

    try {
      const resp = await window.API.post('/site-settings', {})
      const data = resp.data

      if (data && data.status === 'failed') {
        console.error('Failed to fetch site settings:', data.message)
      } else {
        settings.value = data
        isInitialized.value = true
      }
    } catch (e) {
      console.error('Error fetching site settings:', e)
    } finally {
      isLoading.value = false
    }
  }

  const initializeSettings = () => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      try {
        settings.value = JSON.parse(stored)
        isInitialized.value = true
      } catch (error) {
        console.error('Error parsing stored site settings:', error)
      }
    }

    return fetchSiteSettings()
  }

  return {
    settings,
    isInitialized,
    isLoading,
    siteName,
    siteDescription,
    logo,
    logoDark,
    favicon,
    loginBackground,
    contactEmail,
    frontendUrl,
    announcement,
    announcementEnabled,
    tradingEnabled,
    kycEnabled,
    lowBalanceWarning,
    currency,
    currencyCode,
    withdrawalFee,
    seo,
    fetchSiteSettings,
    initializeSettings,
  }
})
