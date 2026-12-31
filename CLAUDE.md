# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Vue.js 3 trading platform frontend application built with Vite, Tailwind CSS, and PrimeVue components. The application provides a complete trading interface with user management, KYC verification, live trading capabilities, and comprehensive account settings.

## Development Commands

### Setup

```bash
npm install
```

### Development Server

```bash
npm run dev
```

Starts the Vite development server with hot-reload.

### Build

```bash
npm run build
```

Compiles and minifies for production.

### Preview Production Build

```bash
npm run preview
```

Locally preview the production build.

### Linting

```bash
npm run lint         # Run all linters
npm run lint:oxlint  # Run oxlint with auto-fix
npm run lint:eslint  # Run eslint with auto-fix
```

The project uses both oxlint (for correctness checks) and eslint. The lint script runs both sequentially.

### Code Formatting

```bash
npm run format
```

Formats source code using Prettier.

## Architecture Overview

### Core Stack

- **Framework**: Vue 3 with Composition API (`<script setup>`)
- **State Management**: Pinia stores
- **Routing**: Vue Router with nested routes
- **UI Library**: PrimeVue with Aura theme
- **Styling**: Tailwind CSS with PrimeUI integration
- **Build Tool**: Vite 7
- **HTTP Client**: Axios with custom interceptors

### Application Structure

#### Main Entry Point

- [main.js](src/main.js) initializes the Vue app, registers Pinia, Vue Router, and PrimeVue with dark mode support
- Global `window.API` object exposes the Axios instance for API calls
- Dark mode is configured via `.dark` CSS class selector

#### Routing Architecture

The application uses a hierarchical routing structure defined in [router/index.js](src/router/index.js):

1. **Public Routes**: About, Support, Packages (accessible to all)
2. **Guest-Only Routes**: Login (accessible only when NOT logged in)
   - Uses `meta: { requiresGuest: true }`
   - Logged-in users redirected to `/live-trade`
3. **Protected Routes** (require authentication):
   - `/live-trade` - Live trading interface
   - `/user-dashboard` - User dashboard with account overview
   - `/user/*` - All user settings routes
4. **User Settings Routes**: Nested under `/user` path with [UserLayout.vue](src/views/UserLayout.vue)
   - Uses `meta: { requiresAuth: true }` on parent route
   - Uses a sidebar navigation with profile display
   - Child routes: settings, security, notifications, currency-preferences, kyc, payment-settings, api-management

**Navigation Guard**:

- Checks `authStore.isLoggedIn` for authentication state
- Routes with `meta.requiresAuth = true` redirect to `/login` if not authenticated
- Routes with `meta.requiresGuest = true` redirect to `/live-trade` if authenticated
- Automatically initializes trade dashboard data in background when user is logged in

#### API Communication Pattern

All API calls MUST follow this standardized pattern (as specified in [AI_Instruction.txt](AI_Instruction.txt)):

```javascript
async activeOrders() {
  try {
    const resp = await API.post('/active-orders', {
      member_id: 1,
      result_type: 'general',
    })
    const data = resp.data
    if (data.status === 'failed') {
      // Handle failure
    } else {
      // Handle success
    }
  } catch (e) {
    // Handle errors
  } finally {
    // Cleanup
  }
}
```

**Key Points**:

- Use `window.API` or import from [ClientApi.js](src/ClientApi.js)
- No additional imports needed for API calls
- Always check `data.status` for 'failed' responses
- Include try-catch-finally blocks
- Base API URL: `https://api.client-account.net/api/v1`

#### API Client Configuration ([ClientApi.js](src/ClientApi.js))

The Axios instance includes critical interceptors:

**Request Interceptor**:

- Retrieves `authToken` from localStorage or sessionStorage
- Adds Bearer token to Authorization header
- Forces HTTPS by replacing http:// URLs

**Response Interceptor**:

- 401 from the auth middleware (expired/invalid token): `authStore.clearAuth()` and redirect to `/login`
- 401 with `success: false` (e.g. wrong current password) and 403 (e.g. order refused for low margin) are business errors: the session is kept and the calling page handles them
- Automatic error handling for unauthorized access

#### Component Architecture

**Layout Components**:

- [App.vue](src/App.vue): Root component with TopHeader and AppFooter
- [UserLayout.vue](src/views/UserLayout.vue): Sidebar layout for user settings pages with profile display and navigation

**Trading Components**:

- [LiveTradeView.vue](src/views/Trade/LiveTradeView.vue): Main trading interface with:
  - Account statistics cards (Balance, Equity, Free Margin, P/L, etc.)
  - TradingView chart integration
  - Order history display
  - Symbol search and buy/sell form
  - KYC verification alert for unverified users

**Trade Partials** (in [src/views/Trade/partial/](src/views/Trade/partial/)):

- `BuySellForm.vue`: Trading order form
- `OrderHistory.vue`: Historical orders display
- `SearchSymbol.vue`: Symbol/instrument search
- `TradingViewChart.vue`: Embedded TradingView chart

#### State Management

Pinia stores are located in [src/stores/](src/stores/) and use Composition API pattern with `defineStore`, `ref()`, and `computed()`.

**Auth Store** ([auth.js](src/stores/auth.js)):

- Manages user authentication state
- Stores user data and auth token in reactive refs
- Provides `isLoggedIn` computed property
- Key methods:
  - `initializeAuth()`: Loads auth state from localStorage on app start
  - `setAuth(user, token)`: Sets authentication state and persists to localStorage
  - `clearAuth()`: Logs out user, clears state, WebSocket, and trade dashboard
- Clears WebSocket and trade dashboard on logout

**Trade Dashboard Store** ([tradeDashboard.js](src/stores/tradeDashboard.js)):

- Centralized state for all trading data
- State includes:
  - `userData` - Balance, equity, margins, P/L
  - `activeOrders`, `pendingOrders`, `closedOrders` - Order arrays
  - `marketStatus` - Market open/closed states
  - `symbolList` - Available trading symbols
  - `selectedSymbol` - Currently selected trading pair
  - `livePrice` - Real-time price updates from WebSocket
  - `financialLogs`, `accountSummary` - Transaction history
  - `isInitialized` - Tracks if data has been loaded
  - `loadingStates` - Individual refresh loading states
- Provides individual refresh methods for manual data updates

#### Styling Approach

- Tailwind CSS utility classes for layout and styling
- Dark theme design with gray-900/800 backgrounds
- PrimeVue components use Aura preset theme
- Gradient effects for cards and UI elements
- Responsive design with mobile-first approach

### Trade Dashboard Initialization Pattern

The application uses a sophisticated background data loading pattern via [initiateTradeDashboard.js](src/utils/initiateTradeDashboard.js):

**Initialization Trigger**:

- Called automatically by router navigation guard in [router/index.js](src/router/index.js)
- Only runs once per session when user is logged in
- Runs in background - does not block navigation

**Data Loading**:

- Fetches all trading data in parallel using `Promise.all()`
- API endpoints fetched:
  1. `/user-data` - User balance, equity, margins
  2. `/active-orders` - Current open positions
  3. `/pending-orders` - Pending limit orders
  4. `/closed-orders` - Order history
  5. `/market-status` - Market open/closed status
  6. `/symbol-list` - Available trading pairs
  7. `/financial-logs` - Transaction history
  8. `/account-summary` - Deposits/withdrawals
- Updates `tradeDashboard` store with all fetched data
- Sets `isInitialized` to true when complete

**UI Pattern**:

- Components check `tradeDashboard.isInitialized` before rendering
- Show skeleton loading UI while `isInitialized` is false
- Individual refresh methods available for manual updates

### Real-time Data with WebSocket

**WebSocket Connection** ([symbolPriceWebSocket.js](src/utils/symbolPriceWebSocket.js)):

- Connects to: `wss://api.fica-inquiry.com/ws`
- Provides live price updates for trading symbols
- Price data stored in `tradeDashboard.livePrice` ref
- Connection managed by utility, cleared on logout

### Internationalization (i18n)

**Configuration** ([i18n/index.js](src/i18n/index.js)):

- Uses Vue I18n v9 with Composition API
- Supported languages: English (`en`) and Arabic (`ar`)
- Language stored in localStorage under `language` key
- Default language: Arabic (`ar`)
- Locale files: [en.json](src/i18n/locales/en.json) and [ar.json](src/i18n/locales/ar.json)

**RTL Support**:

- `tailwindcss-rtl` plugin provides RTL utilities
- [App.vue](src/App.vue) watches locale changes and sets `dir` attribute on `<html>` element
- `dir="rtl"` for Arabic, `dir="ltr"` for English

**Usage in Components**:

```javascript
import { useI18n } from 'vue-i18n'
const { t, locale } = useI18n()
// In template: {{ t('key.path') }}
```

### Authentication Flow

1. Auth tokens stored in localStorage (`authToken` key)
2. User object stored in localStorage (`user` key) as JSON
3. Auth store (`auth.js`) provides reactive `isLoggedIn` state
4. The response interceptor clears the session and redirects to `/login` when the token is expired (401)

### Path Aliasing

- `@` alias resolves to `./src` directory (configured in [vite.config.js](vite.config.js))
- Use `@/components/...` instead of relative paths when importing

## Node Version Requirements

- Node.js: `^20.19.0 || >=22.12.0` (specified in package.json engines)

## Development Notes

### PrimeVue Integration

- PrimeVue components are globally available after registration in main.js
- Icons from `primeicons` package are available via `pi pi-*` classes
- Dark mode toggled via `.dark` CSS class on root element

### Vue DevTools

- Vite plugin for Vue DevTools is enabled in development
- Helps debug Vue components, Pinia stores, and routing

### Tailwind Configuration

- Configured with PostCSS ([postcss.config.js](postcss.config.js))
- TailwindCSS PrimeUI plugin provides PrimeVue-specific utilities
- TailwindCSS RTL plugin provides RTL/LTR utilities for Arabic support
- Configuration in [tailwind.config.js](tailwind.config.js)

### Prettier Configuration

- **Semi**: false - No semicolons
- **Single Quote**: true - Use single quotes
- **Print Width**: 100 characters
- Configuration in [.prettierrc.json](.prettierrc.json)
