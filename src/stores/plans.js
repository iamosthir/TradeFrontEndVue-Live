import { defineStore } from 'pinia'
import { ref } from 'vue'

/**
 * Last loaded plan lists, kept for the session so the AI Technology,
 * Packages, Account Types and My AI plans pages show them at once on the next visit instead
 * of a skeleton. The pages still request fresh data every time and replace
 * these when it arrives (stale-while-revalidate); nothing here calls the API.
 *
 * The user's own lists (applications, AI investments) are stored with the id
 * of the user they belong to and are only returned for that user, so another
 * account signing in on the same tab never sees them.
 */
export const usePlansStore = defineStore('plans', () => {
  // Public lists
  const aiPrograms = ref(null)
  const packages = ref(null)
  const clientTypes = ref(null)

  // Per user: { userId, rows }
  const subscriptions = ref(null)
  const aiInvestments = ref(null)

  const forUser = (entry, userId) =>
    entry && userId != null && entry.userId === userId ? entry.rows : null

  const getSubscriptions = (userId) => forUser(subscriptions.value, userId)
  const setSubscriptions = (userId, rows) => {
    subscriptions.value = userId != null ? { userId, rows } : null
  }

  const getAiInvestments = (userId) => forUser(aiInvestments.value, userId)
  const setAiInvestments = (userId, rows) => {
    aiInvestments.value = userId != null ? { userId, rows } : null
  }

  const clear = () => {
    aiPrograms.value = null
    packages.value = null
    clientTypes.value = null
    subscriptions.value = null
    aiInvestments.value = null
  }

  return {
    aiPrograms,
    packages,
    clientTypes,
    getSubscriptions,
    setSubscriptions,
    getAiInvestments,
    setAiInvestments,
    clear,
  }
})
