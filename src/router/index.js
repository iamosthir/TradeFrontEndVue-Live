import { createRouter, createWebHistory } from 'vue-router'
import Login from '../views/LoginView.vue'
import ValidateUserAccess from '../views/ValidateUserAccess.vue'
import UserDashboard from '../views/UserDashboard.vue'
import { initiateTradeDashboard, isUserLoggedIn } from '@/utils/initiateTradeDashboard'
import { initOrderEventsEcho } from '@/utils/orderEventsEcho'
import LiveTradeView from '@/views/Trade/LiveTradeView.vue'
import AboutView from '../views/AboutView.vue'
import PackagesView from '../views/PackagesView.vue'
import AccountTypesView from '../views/AccountTypesView.vue'
import SupportView from '../views/SupportView.vue'
import AiTechnologyView from '../views/AiTechnologyView.vue'
import OrdersView from '../views/OrdersView.vue'
import WalletView from '../views/WalletView.vue'
import HomeDashboardView from '../views/HomeDashboardView.vue'
import UserLayout from '../views/UserLayout.vue'
import UserSettings from '../views/user/UserSettings.vue'
import UserSecurity from '../views/user/UserSecurity.vue'
import UserNotifications from '../views/user/UserNotifications.vue'
import UserCurrencyPreferences from '../views/user/UserCurrencyPreferences.vue'
import UserKYC from '../views/user/UserKYC.vue'
import UserPaymentSettings from '../views/user/UserPaymentSettings.vue'
import UserAPIManagement from '../views/user/UserAPIManagement.vue'
import UserFastKYC from '../views/user/UserFastKYC.vue'
import UserDeposit from '../views/user/UserDeposit.vue'
import UserWithdraw from '../views/user/UserWithdraw.vue'
import UserTransactions from '../views/user/UserTransactions.vue'
import UserAiPlans from '../views/user/UserAiPlans.vue'
import UserVerificationDocuments from '../views/user/UserVerificationDocuments.vue'
import { useAuthStore } from '@/stores/auth'
import SubTradeView from '@/views/SubTradeView.vue'
import { getAuthenticatedLandingRoute } from '@/utils/authenticatedLandingRoute'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeDashboardView,
      meta: { requiresAuth: true, title: 'Home' }, // Guests are sent to login by the guard
    },
    {
      path: '/login',
      name: 'login',
      component: Login,
      meta: { requiresGuest: true, title: 'Login' }, // Only accessible when NOT logged in
    },
    {
      // Same component as /login — it renders the register form when the active
      // route is `register`. Keeps a single source of design for both pages.
      path: '/register',
      name: 'register',
      component: Login,
      meta: { requiresGuest: true, title: 'Register' }, // Only accessible when NOT logged in
    },
    {
      path: '/validate-user-access/:token',
      name: 'validate-user-access',
      component: ValidateUserAccess,
      meta: { title: 'Validating Access' },
    },

    {
      path: '/about',
      name: 'about',
      component: AboutView,
      meta: { title: 'About Us' },
    },
    {
      path: '/user-dashboard',
      name: 'user-dashboard',
      component: UserDashboard,
      meta: { requiresAuth: true, title: 'Dashboard' }, // Requires authentication
    },

    {
      path: '/live-trade',
      name: 'live.trade',
      component: LiveTradeView,
      meta: { requiresAuth: true, title: 'Live Trading' }, // Requires authentication
    },

    {
      path: '/orders',
      name: 'orders',
      component: OrdersView,
      meta: { requiresAuth: true, title: 'Orders' },
    },

    {
      path: '/wallet',
      name: 'wallet',
      component: WalletView,
      meta: { requiresAuth: true, title: 'Wallet' },
    },

    {
      path: '/packages',
      name: 'packages',
      component: PackagesView,
      meta: { title: 'Packages' },
    },

    {
      path: '/account-types',
      name: 'account-types',
      component: AccountTypesView,
      meta: { title: 'Account Types' },
    },
    {
      path: '/support',
      name: 'support',
      component: SupportView,
      meta: { title: 'Support' },
    },

    {
      path: '/ai-technology',
      name: 'ai-technology',
      component: AiTechnologyView,
      meta: { title: 'Our AI Technology' },
    },

    // --- NEW USER LAYOUT ROUTE ---
    {
      path: '/user',
      component: UserLayout,
      meta: { requiresAuth: true, title: 'User Area' }, // All user settings require authentication
      children: [
        // Redirect /user to /user/settings by default
        {
          path: '',
          redirect: { name: 'user.settings' },
        },
        {
          path: 'settings',
          name: 'user.settings',
          component: UserSettings,
          meta: { title: 'Account Settings' },
        },
        {
          path: 'security',
          name: 'user.security',
          component: UserSecurity,
          meta: { title: 'Security Settings' },
        },
        {
          path: 'notifications',
          name: 'user.notifications',
          component: UserNotifications,
          meta: { title: 'Notifications' },
        },
        {
          path: 'currency-preferences',
          name: 'user.currency-preferences',
          component: UserCurrencyPreferences,
          meta: { title: 'Currency Preferences' },
        },
        {
          path: 'kyc',
          name: 'user.kyc',
          component: UserKYC,
          meta: { title: 'KYC Verification' },
        },
        // {
        //   path: 'payment-settings',
        //   name: 'user.withdraw',
        //   component: UserPaymentSettings,
        //   meta: { title: 'Payment Settings' },
        // },
        {
          path: 'api-management',
          name: 'user.api-management',
          component: UserAPIManagement,
          meta: { title: 'API Management' },
        },
        {
          path: 'fast-kyc',
          name: 'user.fast-kyc',
          component: UserFastKYC,
          meta: { title: 'Fast KYC' },
        },
        {
          path: 'deposit',
          name: 'user.deposit',
          component: UserDeposit,
          meta: { title: 'Deposit Funds' },
        },
        {
          path: 'withdraw',
          name: 'user.withdraw',
          component: UserWithdraw,
          meta: { title: 'Withdraw Funds' },
        },
        {
          path: 'transactions',
          name: 'user.transactions',
          component: UserTransactions,
          meta: { title: 'Transaction History' },
        },
        {
          path: 'ai-plans',
          name: 'user.ai-plans',
          component: UserAiPlans,
          meta: { title: 'My AI Plans' },
        },
        {
          path: 'subtrade',
          name: 'user.subtrade',
          component: SubTradeView,
          meta: { title: 'Sub Trade' },
        },
        {
          path: 'verification-documents',
          name: 'user.verification-documents',
          component: UserVerificationDocuments,
          meta: { title: 'Verification Documents' },
        },
      ],
    },
  ],
})

router.beforeEach((to, from, next) => {
  console.log(`Router navigating from ${from.path} to ${to.path}`)

  const authStore = useAuthStore()
  const isAuthenticated = authStore.isLoggedIn

  console.log('Router guard - isAuthenticated:', isAuthenticated)
  console.log('Router guard - authToken in localStorage:', localStorage.getItem('authToken'))

  // Set document title based on route meta
  if (to.meta.title) {
    document.title = `${to.meta.title}`
  } else {
    document.title = 'Nawat Capital & Investments'
  }

  if (to.meta.requiresAuth && !isAuthenticated) {
    console.log('Route requires auth but user not authenticated, redirecting to login')
    return next({ name: 'login' })
  }

  if (to.meta.requiresGuest && isAuthenticated) {
    console.log('Route requires guest but user is authenticated, redirecting to landing page')
    return next(getAuthenticatedLandingRoute())
  }

  if (isUserLoggedIn()) {
    console.log('User is logged in, calling initiateTradeDashboard')
    initiateTradeDashboard()
    // Listens for admin-side order edits. Self-guards against repeat calls.
    initOrderEventsEcho()
  }

  next()
})

export default router
