const MOBILE_VIEWPORT_QUERY = '(max-width: 767px)'

export const isMobileViewport = () => window.matchMedia(MOBILE_VIEWPORT_QUERY).matches

export const getAuthenticatedLandingRoute = () => ({
  name: isMobileViewport() ? 'home' : 'live.trade',
})
