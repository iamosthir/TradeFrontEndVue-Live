/**
 * Pusher/Echo listener for admin-side order edits.
 *
 * The admin panel dispatches an OrderChanged event whenever it mutates an order
 * (open price, close price, lots, dates, close/reopen, delete, refund). Without
 * this listener those edits only surface when the 10s poll happens to notice,
 * and P/L — which the client derives from the order's unit_price — stays wrong
 * until then.
 *
 * Each customer gets their own private channel, orders.user.{id}, rather than a
 * shared channel filtered on arrival: a customer should never receive another
 * customer's order traffic in the first place. The server authorizes the
 * subscription in TraderApi's routes/channels.php.
 *
 * The event carries only an order id and an action, never figures — we re-fetch
 * so the API stays the single source of truth for what this user may see.
 */

import Echo from 'laravel-echo'
import Pusher from 'pusher-js'
import API from '@/ClientApi'
import {
  refreshActiveOrders,
  refreshPendingOrders,
  refreshClosedOrders,
  refreshUserData,
} from './initiateTradeDashboard'

// Echo's pusher connector resolves the client off the global.
window.Pusher = Pusher

// The Pusher *key* is public by design — it ships in every browser client. Only
// the secret is server-side. Overridable for staging via Vite env.
// Must be the same Pusher app as TraderApi/TraderAdmin broadcast on — different
// apps are isolated buses, so a mismatch fails silently apart from a channel
// subscription error.
const PUSHER_KEY = import.meta.env.VITE_PUSHER_APP_KEY || '87db56c06d7bf559f184'
const PUSHER_CLUSTER = import.meta.env.VITE_PUSHER_APP_CLUSTER || 'ap2'

// An admin editing several fields on one order fires several events in a row.
// Coalesce them into one round of refreshes.
const REFRESH_DEBOUNCE = 300

let echo = null
let currentChannel = null
let refreshTimer = null

/**
 * Read the logged-in user id the same way the rest of the app reads auth state,
 * so this module doesn't have to import the auth store (which imports this one
 * for teardown).
 */
function getUserId() {
  try {
    const stored = localStorage.getItem('user')
    if (!stored) return null
    const id = JSON.parse(stored)?.id
    return id ? Number(id) : null
  } catch (error) {
    console.error('Could not read user id for order events:', error)
    return null
  }
}

/**
 * Re-pull everything an order edit can move: the order lists themselves plus
 * balance/margin, which a close or refund changes. Debounced.
 */
function scheduleRefresh() {
  if (refreshTimer) clearTimeout(refreshTimer)

  refreshTimer = setTimeout(async () => {
    refreshTimer = null
    try {
      await Promise.all([
        refreshActiveOrders(),
        refreshPendingOrders(),
        refreshClosedOrders(),
        refreshUserData(),
      ])
      console.log('✅ Order data refreshed after admin change')
    } catch (error) {
      console.error('Error refreshing after order change:', error)
    }
  }, REFRESH_DEBOUNCE)
}

/**
 * Connect and subscribe to this user's order channel. Safe to call repeatedly —
 * the router guard calls it on every navigation.
 */
export function initOrderEventsEcho() {
  if (echo) return

  const userId = getUserId()
  if (!userId) {
    console.warn('⚠️ No user id available, skipping order event subscription')
    return
  }

  console.log('🔌 Connecting to Pusher for order updates...')

  try {
    echo = new Echo({
      broadcaster: 'pusher',
      key: PUSHER_KEY,
      cluster: PUSHER_CLUSTER,
      forceTLS: true,
      // Authorize through the app's axios instance so the Sanctum bearer token,
      // base URL and 401 handling all stay defined in one place.
      channelAuthorization: {
        customHandler: ({ socketId, channelName }, callback) => {
          API.post('/broadcasting/auth', {
            socket_id: socketId,
            channel_name: channelName,
          })
            .then((response) => callback(null, response.data))
            .catch((error) => {
              console.error('Channel authorization failed:', error)
              callback(error, null)
            })
        },
      },
    })

    currentChannel = `orders.user.${userId}`

    echo
      .private(currentChannel)
      .listen('.order.changed', (event) => {
        // Leading dot: the event broadcasts as a custom name, not its FQCN.
        console.log('📢 Order changed by admin:', event)
        scheduleRefresh()
      })
      .error((error) => {
        console.error('❌ Order channel subscription error:', error)
      })

    console.log(`✅ Subscribed to private-${currentChannel}`)
  } catch (error) {
    console.error('❌ Failed to initialize order events Echo:', error)
    echo = null
    currentChannel = null
  }
}

/**
 * Tear down on logout so the next user doesn't inherit this subscription.
 */
export function closeOrderEventsEcho() {
  if (refreshTimer) {
    clearTimeout(refreshTimer)
    refreshTimer = null
  }

  if (echo) {
    console.log('🔌 Closing order events Pusher connection...')
    if (currentChannel) echo.leave(currentChannel)
    echo.disconnect()
    echo = null
    currentChannel = null
  }
}
