import { onBeforeUnmount, ref } from 'vue'

// Design v2 layout switch: the website layout from 1024px, the app layout
// below it. Same breakpoint as the shell (src/assets/design-v2/shell.css).
export const DESKTOP_QUERY = '(min-width: 1024px)'

/** Reactive `isDesktop`, updated when the window crosses the breakpoint. */
export function useIsDesktop() {
  const query = window.matchMedia(DESKTOP_QUERY)
  const isDesktop = ref(query.matches)
  const update = (e) => {
    isDesktop.value = e.matches
  }
  query.addEventListener('change', update)
  onBeforeUnmount(() => query.removeEventListener('change', update))
  return isDesktop
}
