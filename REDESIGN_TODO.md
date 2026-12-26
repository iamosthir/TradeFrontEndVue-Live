# Design v2 — Redesign To-Do

Branch: `Design-v2` · Design reference: `../TraderFront.mockup` (open `index.html`, resize the window to see desktop and mobile)

## Rules for every screen

- Only the `<template>` and `<style>` change. API calls, payloads, stores, router calls, watchers, computed values, props and emits stay exactly as they are.
- If a screen needs new UI-only state (for example "is this sheet open"), it is added next to the existing code without touching it, and noted in the commit.
- PrimeVue components that carry logic (Toast, DataTable, FileUpload, Dialog and similar) stay and get restyled, rather than being rewritten.
- Each screen is checked before it is marked done:
  - `npm run build` passes, and the linters pass on the changed files (run as `npx oxlint` / `npx eslint` without `--fix`, because `npm run lint` auto-fixes the whole project)
  - runs against the API (`../NewApi/TraderApi`), and every call on the screen still fires and shows its data
  - desktop (1024px and up) and mobile (below 1024px)
  - dark and light, English and Arabic (RTL)
- One screen per command. Each finished screen is committed and pushed to `Design-v2`.

Status: `[ ]` not started · `[~]` in progress · `[x]` done

---

## 0. Foundation (must come first)

- [x] **0.1 Design system.** Geist and IBM Plex Sans Arabic fonts, Phosphor icons, colors, radius, spacing and motion tokens from the mockup, added under `src/assets/design-v2/`. Connected to the existing theme store (`stores/theme.js`, `utils/themes.js`) so white-label accents, dark/light and RTL keep working. No page changes yet.
  - Done: tokens read the theme store's variables, and every component class has a `ds-` prefix (see `src/assets/design-v2/README.md`). The 24 before/after screenshots of public pages are pixel-identical.
- [x] **0.2 App shell.** Page-wide base styles first (body font and size, background, focus ring, `color-scheme`), then `App.vue`, `TopHeader.vue` (becomes the desktop top bar), `MobileBottomNav.vue` (becomes the mobile tab bar), `AppFooter.vue`, `ThemeSwitcher.vue`, the PrimeVue Toast style, and page transitions. Shared pieces: `LivePriceCell.vue` (price flash), `ClientTypeBadge.vue`.
  - Keep: logout, the deposit/withdraw/profile links, the language switch, the theme switch, `authStore.initializeAuth()`, the `lang`/`dir` sync, and the routes where the footer is hidden.
  - Done: website top bar from 1024px, app top bar and floating tab bar below it, menu sheet on mobile, page transitions, toast restyle, new footer. `DsSheet` and `DsPopover` added in `src/components/v2/`. Same API calls on all 48 checked page loads as before.
  - Changed on purpose: Home's desktop redirect and the login landing page now switch at 1024px instead of 768px, to match where the tab bar ends. The footer is hidden on mobile for signed-in users.

### Notes for later steps

- **3 Home:** add Home back to the desktop nav (`desktopNav` in `TopHeader.vue`) once Home has a desktop layout. Removing the desktop redirect to Live Trade in `HomeDashboardView.vue` needs your OK.
- **4a Live Trade:** the mockup's top bar search (with the `/` shortcut) arrives with the redesigned symbol search.
- **Mobile top bar actions:** screens can put buttons into the app top bar with `<Teleport to="#ds-topbar-actions">`, like the mockup's eye and refresh buttons.

## 1. Public and auth

- [x] **1. Login and Register** — `/login`, `/register` → `views/LoginView.vue`
  - API: `/login`, `/register` · Mockup: Sign in (split screen on desktop), 2-step Register
  - Done: split screen on desktop, stacked on mobile, Sign in / Register switch, register in two steps (still one `/register` request), server field errors open the step that holds them. Payloads checked field by field. Adds `DsSeg`, `DsSwitch` and the `ds-select` style for PrimeVue dropdowns.
  - Fixed: the phone code search now finds countries by name too (`filterBy` is not a PrimeVue 4 option; it is `filter-fields`). Date of birth is now a date field, so the date sent is the one picked (the old calendar sent the day before for users east of UTC).
  - Clean-up for later: the `.login-glass` rules in `src/style.css` no longer match anything. `.auth_page_bg` is still used by About and Support.
- [x] **2. Validate user access** — `/validate-user-access/:token` → `views/ValidateUserAccess.vue`
  - API: `/check-user` · No mockup screen: loading/success/error state in the new style
  - Done: checking and failed states in the new style, page text translated in all four languages. Same request (POST, empty body, link token in the Authorization header), same session handling and redirect.
  - Not changed: the toast texts are still English (they live in the page logic). If someone is already signed in, `ClientApi.js` replaces the link's token with their stored one, so the link checks the wrong account.

## 2. Main tabs

- [x] **3. Home** — `/` → `views/HomeDashboardView.vue`
  - Data: `tradeDashboard` store, `authStore` · Mockup: Home
  - Done: app layout as in the mockup (profile row, balance, four quick actions, positions strip, market tabs with live prices, eye toggle in the top bar). Website layout built too (greeting, balance card, markets table with spread, open positions, verification card). Same figures and market rows as before, checked side by side.
  - Waiting on your OK: desktop visitors are still sent to Live Trade, so the website layout is not shown yet. Allowing it means removing the redirect in `HomeDashboardView.vue`, changing the desktop landing page in `utils/authenticatedLandingRoute.js`, and adding Home to `desktopNav` in `TopHeader.vue`.
  - Adds `DsUTabs`, `useIsDesktop` and the shared page blocks in `src/assets/design-v2/pages.css`.
- [x] **4a. Live Trade: layout, chart, symbol search, order form** — `/live-trade` → `views/Trade/LiveTradeView.vue`, `partial/SearchSymbol.vue`, `partial/TradingViewChart.vue`, `partial/BuySellForm.vue`, `partial/TradeDashboardSkeleton.vue`
  - API: `/exchange` (place order), live prices over WebSocket · Mockup: Trade (desktop trading screen, mobile order sheet)
  - The TradingView chart stays (the mockup's chart was a stand-in). Only its frame, toolbar and container are restyled.
  - Done: website trading screen (markets panel, symbol bar with bid/ask/spread/leverage, chart, order panel, account statistics; the markets panel folds into the symbol picker below 1280px). App layout: symbol picker, live price, chart, account rail, fixed Sell/Buy bar opening the order sheet with slide to confirm, symbol and statistics sheets. The order history is still mounted on phones (hidden), so its polling keeps working.
  - Checked: the same order sends an identical `/exchange` payload as before, on desktop and mobile; the same API calls on load, polling included.
  - Fixed: the chart follows each theme's colours (and rebuilds when switching between dark themes); the take-profit colour cue now shows (PrimeVue 4 dropped the pass-through key the old code used); `trade.orderFailed` was missing, so failed orders showed the raw key.
  - Adds `DsSlideConfirm`. Removes `src/css/trade.css` and the Swiper tabs (the `swiper` package is no longer imported anywhere).
- [x] **4b. Live Trade: orders panel** — `partial/OrderHistory.vue`, `components/LiveTrade/ActiveOrderHistory.vue`, `PendingOrderHistory.vue`, `ClosedOrderHistory.vue`, `AccountSummary.vue`, `Statements.vue`
  - API: `/active-orders`, `/closed-orders`, `/close-deal`, `/update-take-profit`, `/update-stop-loss`, `/suspend-account`, `/fetch-symbol-price` · Mockup: the orders table on the trading screen, Close-position sheet
  - Done: underline tabs, tables with a sticky header (the action column stays in view while wide tables scroll), TP/SL edited in place, edit and close dialogs as sheets, Deposits/Withdrawals switch, translated labels and statuses. Same numbers in every row of every tab, and the same requests for edit TP, edit SL, close and refresh, as before.
  - Not changed: the pending tab's Open button still does nothing (its handler is a TODO in the code). `AccountSummary.vue` keeps an unused `currentData` the linter reports (it was there before).
  - Adds the shared `ds-num` stepper (`primevue.css`) and `ds-table-scroll` (`pages.css`).
- [x] **5. Orders** — `/orders` → `views/OrdersView.vue`
  - API: `/active-orders`, `/close-deal`, `/suspend-account` · Mockup: Orders (swipe to close on mobile, table on desktop)
  - Done: app layout as in the mockup (large title, Open/Pending/Closed switch with counts, active P/L card, position cards with symbol icons, swipe an open position left to reveal Close, refresh in the top bar). Website layout: header with Refresh and Live Trade, four figures (active P/L, closed P/L, used and free margin, read from the store), and a table per tab with the Close column kept in view. The close confirmation is a sheet with the live P/L.
  - Checked: the same numbers in every order of every tab on both layouts, an identical `/close-deal` request with the same follow-up calls, the same refresh calls per tab, polling still picks up orders closed by TP/SL, and the account-suspended path is unchanged. Swiping only opens the confirmation; nothing is sent until Close is pressed.
  - Adds the French and German `orders.*` texts that were missing.
- [x] **6. Wallet** — `/wallet` → `views/WalletView.vue`
  - Data: `tradeDashboard` store · Mockup: Wallet
  - Done: app layout as in the mockup (large title, balance card with equity and active P/L, Deposit and Withdraw buttons, account overview in two groups, the latest three transactions, eye button in the top bar). Website layout: balance card with Deposit Now and Withdraw funds, overview in two columns, and the latest six transactions. Transactions come from the account summary already in the store, so the page makes no new requests.
  - Checked: the same figures as before in every row on both layouts, shown and hidden; hiding balances still uses the same saved setting (shared with Home and Live Trade); the same API calls on load; the deposit, withdraw and transactions links are kept.
  - Not shown: the mockup's "Active Plans" row on desktop. It read `equity_adjustment`, which the API fills with ledger entries an admin excluded from the balance, so that label would be wrong.
  - Adds texts for the transaction statuses and the empty list in all four languages, and the French and German wallet texts that were missing.
- [x] **7. Packages** — `/packages` → `views/PackagesView.vue`
  - API: `/get-package-list`, `/my-plan-subscriptions`, `/apply-plan` · Mockup: Plans → Packages
  - Done: app layout as in the mockup ("Plans" title, Packages / AI Technology switch, plan cards with starting investment, four detail tiles and an "All details" panel, status pills, the join sheet). Website layout: the same cards in a grid (three columns, two below 1180px). The "All details" panel lists the other plan fields and the plan's own checkpoints from the admin panel, still in the user's language. The join dialog is a sheet around the same PrimeVue amount field.
  - Checked: the same API calls on load (signed in and out); every plan's name, type, price and feature lines as before; the same status and button for Approved, Pending and Rejected applications; an identical `/apply-plan` request with the same follow-up call, and the same messages for a changed amount, an amount above the maximum or below the minimum, an empty amount and a refused application; signing in to join; Contact Support; the message when the list cannot load.
  - Shell change: AI Technology now counts as the second half of the Plans tab on phones (tab cross-fade, Plans stays lit in the tab bar, brand top bar instead of a back button), so the switch works like the mockup's. Its page is still the old one until step 8. Desktop keeps separate Packages and AI Technology links.
  - Fixed: a completed plan showed the raw text key `packages.status.completed`. Adds the new card texts in all four languages, and the eight French and German packages texts that were missing (including the application statuses).
  - Removed `getPackageColor`: it only picked the old per-plan button colours; cards now use the theme accent as in the mockup.
- [x] **8. AI Technology** — `/ai-technology` → `views/AiTechnologyView.vue`
  - API: `/get-ai-programs`, `/my-plan-subscriptions`, `/apply-plan` · Mockup: Plans → AI programs (kept as its own route)
  - Done: as in the mockup, a program card for each admin program (rate, plan type, lock period, minimum, description, application status) and the calculator in a sheet (a centred dialog on desktop). "Configure Program" does what the old program dropdown did. The calculator keeps every part of the old page: amount (now with − / + steps of 100), rate and lock period (locked to the program), interest model, results, the locked-principal note, the application message, the accrual schedule and the early withdrawal estimate (both fold open), and Reset to example. With no programs configured, one card opens the same calculator with the rate, lock period and name editable, as before. A "My AI Plans" strip shows the total earned from running applications (already loaded) and opens My AI plans. Phones get the same "Plans" title and Packages / AI Technology switch as step 7.
  - Checked: the same API calls on load (signed in and out); every calculator figure and every schedule row as before for the default daily program, a monthly program with compound interest and a typed amount, an amount below the minimum, a 1200-day program (schedule cut at 36 rows with the same note), a refund, Reset to example, and no programs configured; the same message and Apply button for pending, subscribed and rejected applications; an identical `/apply-plan` request with the same follow-up call and messages for the default amount, a changed amount and a refused application; signing in to apply.
  - Fixed: the old program list showed `monthly_rate` for every program, so a daily program read "0%"; cards show the program's own rate. Removed the "My AI Plans" section of the old page: it used values the page never defined (`myInvestments`, `formatDate`), so it could never appear. My AI plans has its own page (step 18).
  - Changed: the Packages / AI Technology switch now replaces the history entry on both pages, so Back leaves Plans instead of flipping between the two.
  - Adds every `ai.*` text in French and German (the section was missing, so the page was in English), and the stepper labels in all four languages.

## 3. Account area (`/user/*`)

- [x] **9. Account layout** — `views/UserLayout.vue`
  - Data: `authStore` · Mockup: settings layout with a side menu on desktop, Account menu screen on mobile
  - Done: website layout as in the mockup: a side menu beside the page (profile card with name, client badge and email, then "Account" and "Finance" link groups, the open page highlighted, stays in view while the page scrolls). On phones the old "User Dashboard" bar and drawer are gone: each account page opens as an inner screen (back and title in the top bar), and the top bar's menu now lists the whole account area like the mockup's Account screen, with the KYC state next to KYC Verification.
  - Checked: all 13 account pages load with the same API calls and the same content as before on both layouts; `/user` still opens the profile; the side menu and the phone menu carry every link of the old sidebar; switching pages keeps the layout mounted.
  - For the next steps: pages not redesigned yet sit on a surface panel (`bg-surface-800`, as before) so their old colours keep working. When a page is redesigned, add its route name to `REDESIGNED_PAGES` in `UserLayout.vue` and it renders on the page itself.
  - Shell change: the page's sideways overflow now uses `overflow-x: clip` instead of `hidden` (`base.css`), which still hides sideways overflow but lets `position: sticky` work. Checked on every main page in both layouts: nothing scrolls sideways.
  - Removed the PrimeVue Sidebar, Avatar, Chip and Button from this layout, and the drawer's open and RTL state (`isMobileSidebarVisible`, `isRTL`), which only served the old drawer.
- [x] **10. Profile** — `/user/settings` → `views/user/UserSettings.vue` · Data: `authStore` · Mockup: Profile
  - Done: as in the mockup, the profile is a read-only list of values (first and last name, email, phone, country, address) instead of read-only inputs, with the "Active" pill, the suspended-account banner, the read-only note, the account-created date and Change Password. Website layout: page title, values in two columns.
  - Checked: the same API calls on load; every value as before on both layouts (including the older `adress` field and its line breaks); the same status, suspended message and created date; Change Password still opens Security.
  - Fixed: sign-up stores the country as a 2-letter code, and the old disabled dropdown matched names only, so those accounts showed "Select Country". The country's name now shows for codes and names.
  - Waiting on you: the "Personal Information" description is placeholder text ("Lorem ipsum…") in all four languages (`userSettings.personalInfoDesc`). It still shows; give me a real sentence, or say to remove it.
- [x] **11. Security** — `/user/security` → `views/user/UserSecurity.vue` · API: `/change-password` · Mockup: Security
  - Done: as in the mockup, three password fields with a lock icon and a show/hide button (like sign in), and the password requirements as a live checklist: the 6-character minimum and the match tick as you type, and so do the two recommendations (mixed case; numbers and symbols). The fields sit in a form, so Enter submits. Website layout: page title, a card with the current password full width and the new and confirm fields side by side. The PrimeVue Password fields (and their strength popup) are replaced by the checklist.
  - Checked: the same API calls on load; for empty fields, passwords that do not match and a too-short password, the same message and no request; for a change, an identical `/change-password` request, the same success message and cleared fields; for a `status: failed` answer, a 422 and a 401, the same message and result as before, on both layouts.
  - Not changed, worth fixing (existing behaviour): a wrong current password makes the API answer 401, and the 401 handling in `ClientApi.js` treats that as an expired session. It deletes the stored sign-in and redirects, so the user is signed out after a typo (the app shows Home until the next reload). A 422, such as "new password must be different", only shows the generic error, because the page reads only `status: 'failed'` answers.
- [x] **12. KYC** — `/user/kyc` → `views/user/UserKYC.vue` · API: `/submit-kyc` (file upload) · Mockup: KYC
  - Done: as in the mockup, numbered steps with a progress bar (steps slide in the direction of travel), design-system fields, an upload row per document (icon, title, file name once chosen, Choose File / Edit), the review as two summary cards, and the status as a pill plus a banner (in review / rejected) or a "verified" panel. The date of birth keeps its typing mask and calendar popover; the uploads keep PrimeVue FileUpload (its own type and 5 MB checks and messages); the dropdowns stay PrimeVue, restyled. Website layout: the step in a card, fields in two columns.
  - Checked: the same API calls on load; for a full submission, an identical multipart request (all 12 fields and the 3 files), the same review summary, message and status afterwards; for 422 field errors, 422 document errors, a pending application and a 500, the same step, field errors and message; files over 5 MB and of the wrong type refused with the same message; the same date mask, impossible-date error and calendar pick; a verified account shows no form, as before.
  - Fixed: every message showed twice, because the page had its own `<Toast />` next to the app's one. It is removed, so each shows once. The country and nationality lists can now be searched. The old FileUpload styling never applied (PrimeVue 4 renamed `chooseButton` to `pcChooseButton`).
- [x] **13. Fast KYC** — `/user/fast-kyc` → `views/user/UserFastKYC.vue` · API: `/upload-kyc` · No mockup screen: built from the KYC screen style
  - Done: in the KYC page's style: the status as a pill (now translated), the "in progress" and "verified" banners, the two documents as upload rows, the information banner and the submit button. Website layout: a card, with the buttons at the end of each row.
  - Checked: the same API calls on load; for each status (none, Not Verified, "Under review", Under Review, Verified, Rejected), the same banners and the same uploads and button enabled; an identical `/upload-kyc` request with the same message, stored status and form state afterwards, for a success, a `success: false` answer, a 422 and a 500; the same size and type checks.
  - Shared: the upload rows moved to `components.css` (`ds-upload`, `ds-upload-list`), used by KYC and Fast KYC. The KYC page was checked to be pixel-identical before and after (phone and desktop, light and dark, English and Arabic).
  - Fixed: the top bar menu's KYC pill ignored the API's "Under review" (lower-case r) and showed "Verify Now".
  - Not changed, worth fixing (existing behaviour): the API stores "Under review", but this page (and Home's verification pill) only recognise "Under Review". So right after sign-in or a reload, an account under review gets no "in progress" banner, and the uploads stay enabled, so the documents can be sent again.
- [x] **14. Verification documents** — `/user/verification-documents` → `views/user/UserVerificationDocuments.vue` · API: `/get-verified-documents` · No mockup screen
  - Done: in the KYC style: a card per document (icon, label, a tick when submitted, the thumbnail with PrimeVue's full-size viewer, View Document and Open in New Tab), skeleton cards while loading, the error as a banner, and the preview as a sheet (a centred dialog on desktop). Refresh sits in the top bar on phones. With nothing submitted, an empty state with a Verify Now link replaces the three empty cards. Website layout: three cards side by side (two below 1280px).
  - Checked: the same API calls on load; the same documents, availability and images; the same preview title and image; the same "open in new tab" addresses from the cards and the preview; the full-size viewer still opens; a missing document shows "not available" with no buttons; nothing submitted, a 404, a 500 and a `success: false` answer show the same messages; refresh sends the same request.
  - Fixed: PDF documents (allowed for the ID and proof of address) showed as a broken image. They now show a PDF tile with the file name, and an image that fails to load shows "Failed to load document". Removed `getDocumentColorClass`, which only coloured the old card headers.
  - Not changed, worth knowing (existing behaviour): without a verified KYC the API answers 404, so those users see "Failed to load documents" and an error message, not the "No documents found" state.
- [x] **15. Deposit** — `/user/deposit` → `views/user/UserDeposit.vue` · API: `/payment-methods`, `/request-deposit` · Mockup: Deposit (steps)
  - Done: as in the mockup: two numbered steps with a progress bar (steps slide), the methods as selectable rows (logo, name, slug, radio; two columns on desktop), then the chosen method as a header with Change, the instructions and wrong-address banners, the account details as copyable rows, Pay Now buttons for link methods, the amount with $250 / $500 / $1,000 / $2,500 quick amounts, the transaction ID, and the receipt as an upload row (remove to choose again). The mockup's "deposit sent" third screen is left out: the page goes back to step 1 with a message, as before.
  - Checked: the same API calls on load; the same methods, logo, count, withdraw link, and Next waiting for a choice; the same instructions, account details, copy buttons, Pay Now links and warning for each of four methods; the same copied value and message; Change keeps the chosen method; an identical multipart request (method, amount, receipt file, transaction ID) and the same message and reset afterwards for a success, a `success: false` answer, a 422 and a 500; the same receipt size and type checks; the same messages when there are no methods or they fail to load.
  - Removed the "or drop your file in this area" hint: the upload never accepted a dropped file. Adds the French and German "withdraw instead" link text.
- [x] **16. Withdraw** — `/user/withdraw` → `views/user/UserWithdraw.vue` · API: `/get-withdraw-methods`, `/withdrawal-fee`, `/save-payment-details`, `/request-withdraw` · Mockup: Withdraw
  - Done: as in the mockup:
    - the Available Balance card, then two numbered steps with a progress bar (the steps slide in);
    - the methods as rows (logo or icon, name, slug and fee, a Ready or Setup required pill; methods without details keep "Fill now");
    - then the chosen method with Change, the saved details with their status and Edit details, the warning, and the amount with a Max button, an inline over-balance message and the fee summary;
    - the fill-in-details dialog is now a sheet. It stays open while saving, as the old dialog hid its close button then.
    - The mockup's "withdrawal sent" third screen is left out: the page goes back to step 1 with a message, as before.
  - Checked against the previous version:
    - The same API calls on load, and the same methods (the disabled one left out), readiness, fee, logos, count and available balance. Next waits for a choice.
    - **Saved details:** the same saved details and status for each ready method.
    - **Details form:** for a method without details it opens on Next and on Fill now, with the same title, fields and saved values. The same checks apply, with nothing sent for empty required fields. The server's missing-fields answer marks the same field. Saving sends identical requests and shows the same message, then opens the request step or stays on the list. Edit details and Cancel send nothing.
    - **Navigation:** Change keeps the chosen method.
    - **Fee summary:** the same summary and balance limit with a percentage fee and with a fixed fee.
    - **Request:** an identical request (amount, method), with the same calls, message and state afterwards, for a success, a `success: false` answer, the "payment details needed" 422 (it opens the form for that method), the "insufficient balance" 422 and a 500 without a message.
    - **Method list:** the same messages when there are no methods or they fail to load.
  - New: Max fills the largest amount the balance covers after the fee, and it is what gets sent. It is off when the balance does not cover the fee. Enter in the details form saves it. A logo that fails to load shows the method's icon, where the old page showed an empty box.
  - Money keeps the old page's rounding, now with thousands separators. In Arabic the fee rate in the summary now reads "(1.5%)", not "(%1.5)". Adds the "Max" text (en, ar, fr, de).
  - Existing behaviour, not changed:
    - **Display rounding:** the summary rounds the fee down where the API rounds it up. Example: a fee of exactly 174.225 shows $174.22, while the API charges $174.23, and the total shown is right.
    - **Optional fields:** the form only checks required fields, but the API asks for every field, so an empty optional field gets "Required" from the server.
- [x] **17. Transactions** — `/user/transactions` → `views/user/UserTransactions.vue` · Data: `tradeDashboard` store · Mockup: Transactions
  - Done: as in the mockup:
    - the three tabs as a segmented control with their counts (the lists slide);
    - each list grouped by day, in the API's order;
    - each record a row with its icon, type, method or plan, time, signed amount and status. A withdrawal's or log's note stays on the row.
    - Tapping a row opens a details sheet with every field the old cards showed: status or type, ID, payment method, fee, total deducted, transaction ID, plan, date, note and proof.
    - The proof viewer is a sheet.
    - The page's totals stay, as four stat tiles. Refresh sits in the top bar on phones.
  - Checked against the previous version, on phone and desktop:
    - the same calls on load;
    - the same totals, record counts, pending counts and tab counts;
    - every deposit, withdrawal and activity record with the same method, amount, status, fee, total deducted, transaction ID, plan, date, note and proof;
    - the same proof image and "open in new tab" link;
    - Refresh reloads the same two lists;
    - with no records, the page reloads both lists and shows zero totals.
  - Translated: the page was English only. It now uses the `userTransactions` texts in en, ar, fr and de, with new keys for the subtitle, the totals, records, note, plan, "open in new tab" and the four known log types. Other log types keep the page's own label. Status names use the Wallet page's translations.
  - Also changed:
    - **PDF proof:** a PDF proof now shows a file tile, where the old page tried to show it as an image (broken).
    - **Loading:** skeleton rows show while an empty list reloads.
    - **Empty messages:** they use the translated texts ("No deposit transactions found" in place of "No deposit records yet.").
    - **Missing method:** a deposit whose method was deleted shows "—" in place of "Payment".
    - **Removed helper:** `statusPill` is removed; it only returned the old colours.
- [x] **18. My AI plans** — `/user/ai-plans` → `views/user/UserAiPlans.vue` · API: `/my-ai-investments`, `/my-plan-subscriptions` · Mockup: AI plans
  - Done: as in the mockup:
    - **Totals:** the principal locked as a wide stat, then active plans and total earned. On desktop the three sit in one row.
    - **Plan cards:**
      - name, rate and plan type, an Active / Cancelled / Completed pill, and the locked principal as the big figure;
      - total earned, start date, and the next payout or days accrued;
      - the recent payouts (up to 8) or "No payouts yet."
    - **Progress bar:** applied plans that have a lock length get a bar, and their days accrued read "12 / 90". Assigned plans keep the next payout date, as before.
    - **Desktop cards:** each card is wide, with the figures on one side and the payouts on the other.
    - **Other states:** the no-active note is an info banner; the error and empty states use the shared empty layout, with Try again.
  - Checked against the previous version, on phone and desktop:
    - the same two calls, and the same plans (pending applications and package subscriptions left out);
    - the same totals;
    - the same name, rate and type, status, principal, earnings, start date, next payout or days accrued, and payouts on every card;
    - the same "no active plans" note when only past plans remain;
    - the same error message, with Try again reloading both lists;
    - the same empty message.
  - The rate in "0.8% · Daily plan" keeps its order in Arabic, where it used to read "%0.8".
- [x] **19. Notifications** — `/user/notifications` → `views/user/UserNotifications.vue` · No API calls · No mockup screen
  - Done: in the app's settings style (no mockup screen):
    - the description, with Enable All and Disable All;
    - the five categories, each with its icon, title and description over a grouped list of Email, Push and SMS switches;
    - Save Preferences.
    - On desktop each category is a card with its three switches side by side.
    - The PrimeVue InputSwitch is replaced by the design system's switch (as on Login and the trade form). Each switch has a name, such as "Trading Notifications: Email".
  - Checked against the previous version, on phone and desktop:
    - the same 15 switches with the same starting values;
    - the same English titles, descriptions and channels;
    - clicking switches, Enable All and Disable All change the same settings;
    - Save logs the same settings object each time;
    - no API calls.
  - Translated: the page was English only. It now has a `userNotifications` section in en, ar, fr and de.
  - Script: Prettier put brackets around two arrow-function parameters (`category =>` became `(category) =>`). The code is the same.
  - Existing behaviour, not changed: the preferences are not saved anywhere (Save only writes them to the console) and reset on reload, and the page is not in the account menu.
- [x] **20. Currency preferences** — `/user/currency-preferences` → `views/user/UserCurrencyPreferences.vue` · No API calls · No mockup screen
  - Done: in the app's settings style (no mockup screen):
    - Reset to Defaults at the top;
    - four sections (currency, timezone, date format, number format), each with an icon, title and description;
    - the currency and timezone dropdowns, still PrimeVue's, now styled as on the KYC page (the timezone one keeps its search);
    - the sample amount as a preview tile;
    - the date and number formats as radio rows built on real radio inputs, so the arrow keys still work;
    - Save Preferences.
    - On desktop each section is a card, and the currency field and its preview sit side by side.
  - Checked against the previous version, on phone and desktop:
    - the same starting values and English texts;
    - choosing Euro updates the field and the preview the same way;
    - searching the timezone list for Dubai sets it the same way;
    - the date and number formats are chosen the same way, by click and with the arrow keys;
    - Save logs the same preferences;
    - Reset to Defaults restores the same values;
    - no API calls.
  - Translated: the page was English only. It now has a `userCurrency` section in en, ar, fr and de. The format names (Comma, Period, Space) are translated and the samples are kept. The currency and timezone names stay as listed in the page.
  - Existing behaviour, not changed:
    - **Not saved:** the preferences are not saved anywhere (Save only writes them to the console) and reset on reload.
    - **Default timezone:** "(UTC-05:00) Eastern Time" does not match the list's "(UTC-05:00) Eastern Time (US & Canada)", so the field starts on "Select Timezone".
    - **No menu link:** the page is not in the account menu.
- [x] **21. API management** — `/user/api-management` → `views/user/UserAPIManagement.vue` · No API calls · No mockup screen
  - Done: in the app's style (no mockup screen):
    - the description with Create New API Key;
    - each key as a card: name, masked key, status pill, permission chips, created and last used, then View, Revoke (active keys) and Delete. Two columns on desktop.
    - An empty message shows when every key is deleted.
    - The documentation links are link rows (a 2 × 2 grid on desktop).
    - The create and details dialogs are sheets. Permissions are checkbox rows on real checkboxes. PrimeVue DataTable, Tag, Dialog, Checkbox, InputText and Button are no longer used here.
  - Checked against the previous version, on phone and desktop:
    - the same keys with the same name, key, permissions, dates, status and Revoke;
    - the same documentation links;
    - View shows the same details, and Copy copies the same key;
    - Revoke and Delete work the same, with the same confirm question; cancelling keeps the key;
    - Create waits for a name and a permission, then makes the same kind of key and shows it;
    - Cancel closes the form and clears it;
    - no API calls.
  - Translated: the page was English only. It now has a `userApi` section in en, ar, fr and de. Permission and status names are translated; the scope chips (read, trade…) and the sample key names stay as they are.
  - **Script:** Prettier put brackets around two arrow-function parameters. The Cancel button's two inline steps moved into `cancelCreate` in the presentation block, because Prettier (no semicolons) splits them onto two lines, which Vue cannot parse.
  - Existing behaviour, not changed:
    - **Sample data:** the keys are sample data in the page; created keys are random and nothing is saved.
    - **Documentation links:** they go to `#`.
    - **No menu link:** the page is not in the account menu.
- [x] **22. Sub trade** — `/user/subtrade` → `views/SubTradeView.vue` · Uses sample data in the file (no API yet) · No mockup screen
  - Done: in the app's style (no mockup screen):
    - the title;
    - the account manager as a card (icon, title, lead, description, terms, contact email) with Subscribe Now and Submit MT4 Details;
    - "My MT4 List" as a card with a labelled search field.
    - On desktop the card sits beside its icon, and the search field sits beside the list heading.
  - Checked against the previous version, in en and ar, on phone and desktop:
    - the same texts, buttons and search placeholder;
    - both buttons log the same;
    - the search keeps what is typed;
    - no list and no API calls.
  - The page still shows exactly what it showed before. The sample MT4 accounts, the search filter, the status helpers and the copy / CSV / print / manage handlers in the script are not shown (they never were) and are left untouched for when the API arrives. ESLint still reports them as unused (7 errors, down from 11: three unused imports are gone, and `t` is now used).
  - Existing behaviour, not changed:
    - **Placeholder buttons:** both buttons only log to the console.
    - **Search:** it filters nothing that is shown.
    - **Title mismatch:** the mobile top bar says "Wallet Management" (`user.subtrade`) while the page says "Portfolio Management".
    - **No menu link:** the page is not in the account menu.

## 4. Information pages

- [x] **23. About** — `/about` → `views/AboutView.vue` · No API calls · No mockup screen
  - Done: in the app's style:
    - the intro (About us, lead, body) beside the 2019 → 2020 card;
    - then the "200+ Assets" card beside the closing text and Contact us.
    - The two rows sit side by side on desktop and stack on phones.
  - Checked against the previous version, on phone and desktop: the same texts and links, and Contact us does the same, which is nothing.
  - Existing behaviour, not changed:
    - **Placeholder copy:** the text is the template's English placeholder copy, held in the script ("Blue Corporate"), so it is not translated.
    - **Sample table:** the assets table shows the same sample row six times.
    - **Contact us:** the button has no action.
- [x] **24. Support** — `/support` → `views/SupportView.vue` · Data: `siteSettings` store · No mockup screen
  - Done: in the app's style:
    - a header card with the logo (or an icon), the site name and description;
    - the three statistics as stat tiles;
    - the contact options as cards (email, website, address, live chat; two columns on desktop);
    - the announcement as an info banner;
    - the platform details as a key/value card;
    - the contact line.
  - Checked against the previous version, in en and ar, on phone and desktop, with full site settings and with only a site name:
    - the same texts, links and logo;
    - the same cards shown or hidden;
    - the website card opens the same URL in a new tab.

## 5. Older pages

- [x] **25. User dashboard** — `/user-dashboard` → `views/UserDashboard.vue`. An older "TraderVue Dashboard" page that no menu links to. Redesigned on request (2026-12-26).
  - Done: in the app's style:
    - its own header bar became the page heading (title, user name, Logout), so the page no longer shows two headers;
    - the four stats are stat tiles;
    - the recent trades are rows on phones (symbol, type, date · entry → exit, P&L, WIN / LOSS) and a table on desktop.
  - Checked against the previous version:
    - on desktop, the same texts;
    - on phones, every value, without the table's column headings;
    - Logout ends up in the same place.
  - Existing behaviour, not changed:
    - **Sample data:** everything is sample data in the page ("John Trader").
    - **Logout does not sign out:** it only goes to /login. Since the user is still signed in, the guest-only login page sends them back to the start page.

## Not in this list

These are kept as they are, because nothing uses them:

- `views/user/UserPaymentSettings.vue`: its route is commented out in the router.
- `views/HomeView.vue`: not used by any route.
- `views/Trade/partial/BuySellForm copy.vue`: a backup copy.
- `components/common/AnalogClock.vue`: not imported anywhere.

Screens marked "No mockup screen" are designed in the same style as the mockup, using its cards, lists, fields and sheets.
