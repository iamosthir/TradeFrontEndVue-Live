// Same breakpoint as the app layout (tab bar below 1024px, website above).
const MOBILE_VIEWPORT_QUERY = '(max-width: 1023px)'

export const isMobileViewport = () => window.matchMedia(MOBILE_VIEWPORT_QUERY).matches

export const getAuthenticatedLandingRoute = () => ({
  name: isMobileViewport() ? 'home' : 'live.trade',
})
