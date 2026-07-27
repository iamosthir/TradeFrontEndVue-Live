<script setup>
import { computed } from 'vue'
import { useSiteSettingsStore } from '@/stores/siteSettings'
import { useBrandLogo } from '@/composables/useBrandLogo'

const siteSettingsStore = useSiteSettingsStore()

const siteName = computed(() => siteSettingsStore.siteName)
// Logo follows the active theme (dark logo in dark themes, light logo in light).
const { logoSrc: logoUrl } = useBrandLogo()
const currentYear = computed(() => new Date().getFullYear())
</script>

<template>
  <!-- Main footer container with dark background -->
  <footer class="bg-surface-800 text-surface-400">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <!-- Top Section: Logo and Download Links -->
      <div
        class="flex flex-col lg:flex-row justify-between items-center gap-8 pb-12 border-b border-surface-800"
      >
        <!-- Logo -->
        <a href="#" class="flex items-center gap-3">
          <!-- Logo from settings -->
          <img v-if="logoUrl" :src="logoUrl" :alt="siteName" class="h-10 w-auto" />
          <svg v-else class="w-10 h-10 text-white" viewBox="0 0 24 24" fill="currentColor">
            <path
              d="M12 2L2 7v10l10 5 10-5V7L12 2zm0 2.236L19.09 7.67l-7.09 3.546-7.09-3.546L12 4.236zM4 9.177l7 3.5v7.646L4 16.823V9.177zm16 0v7.646l-7 3.5v-7.646l7-3.5z"
            />
          </svg>
          <span class="text-3xl font-bold text-white">{{ siteName }}</span>
        </a>

        <!-- Download Buttons -->
        <div class="flex flex-wrap justify-center gap-3">
          <a
            href="#"
            class="flex items-center gap-2 bg-surface-900 hover:bg-surface-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            <!-- Windows Icon -->
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path
                d="M0 3.375l9.375-1.375v9.375H0V3.375zM10.625 2v9.375h13.375V.75L10.625 2zM0 12.625h9.375v9.375L0 20.625v-8zM10.625 12.625h13.375v10.625l-13.375 1.625v-12.25z"
              />
            </svg>
            <div>
              <div class="text-xs">{{ $t('footer.downloadPcClient') }}</div>
              <div class="text-sm font-semibold">Windows</div>
            </div>
          </a>
          <a
            href="#"
            class="flex items-center gap-2 bg-surface-900 hover:bg-surface-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            <!-- Apple Icon -->
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path
                d="M19.14 12.27c0 1.25-.45 2.45-1.22 3.39-.74.9-1.7 1.6-2.85 1.88-.23.05-.46.07-.69.07-.76 0-1.49-.24-2.09-.72-.63-.5-1.12-1.17-1.47-1.99-.52-1.18-.81-2.53-.81-3.88 0-1.21.24-2.37.71-3.48.49-1.12 1.2-2.09 2.12-2.86.88-.74 1.9-1.12 3.03-1.12.27 0 .54.02.81.07.38.06.75.19 1.12.37.38.19.72.43 1.04.73-.24.16-.47.34-.69.54-.3.26-.58.58-.82.95-.58.88-.87 1.88-.87 3.01zm-2.69-6.42c.04-.5.15-.98.34-1.43-.6-.31-1.25-.47-1.93-.47-.81 0-1.57.19-2.28.56-.71.38-1.3.89-1.78 1.54-.48.65-.82 1.39-1.02 2.22-.19.82-.28 1.68-.28 2.58 0 1.5.3 2.87.89 4.12.58 1.25 1.39 2.26 2.4 3.02.98.74 2.11 1.11 3.38 1.11.55 0 1.09-.08 1.62-.23.54-.15 1.04-.38 1.51-.69.06-.38.09-.76.09-1.15 0-.84-.21-1.63-.63-2.37-.4-.71-.97-1.28-1.7-1.7-.7-.4-1.46-.6-2.28-.6-.82 0-1.58.21-2.28.63-.35.21-.66.49-.92.83-.2.25-.3.51-.3.79 0 .28.09.53.27.75.18.22.39.33.64.33.27 0 .53-.1.78-.28.25-.19.46-.43.64-.73.23-.38.35-.8.35-1.26 0-.58-.12-1.12-.35-1.62-.23-.5-.54-.9-.92-1.19z"
              />
            </svg>
            <div>
              <div class="text-xs">{{ $t('footer.downloadForThe') }}</div>
              <div class="text-sm font-semibold">MacOS</div>
            </div>
          </a>
          <a
            href="#"
            class="flex items-center gap-2 bg-surface-900 hover:bg-surface-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            <!-- App Store Icon -->
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path
                d="M16.14 2.24c-1.1.02-2.18.3-3.13.82-.95-.52-2.03-.8-3.13-.82C8.61 1.39 7.4.78 6.07.75 4 .7 2.3 2.18 1.25 3.99c-1 1.76-1.1 3.98.24 5.76 1.03 1.35 2.53 2.01 3.95 2.01 1.13 0 2.2-.4 3.11-1.15.89.73 1.94 1.14 3.05 1.14 1.42 0 2.92-.66 3.95-2.01 1.34-1.78 1.24-3.99.24-5.76-1.06-1.8-2.76-3.28-4.75-3.26zM8.88 10.63c-.15.46-.4.89-.72 1.27-.33.39-.72.7-1.17.94-.03-1.09.28-2.15.91-2.99.63-.84 1.5-1.39 2.53-1.57.14-.45.36-.88.66-1.27.3-.39.66-.7 1.07-.93.04 1.1-.28 2.16-.91 3-.63.84-1.5 1.39-2.52 1.57-.28.01-.57-.02-.85-.02zM15.13 10.6c.15.46.4.89.72 1.27.33.39.72.7 1.17.94.03-1.09-.28-2.15-.91-2.99-.63-.84-1.5-1.39-2.53-1.57-.14-.45-.36-.88-.66-1.27-.3-.39-.66-.7-1.07-.93-.04 1.1.28 2.16.91 3 .63.84 1.5 1.39 2.52 1.57.28 0 .57-.03.85-.01zM22.75 16.01c-1.06-1.8-2.76-3.28-4.75-3.26-1.1.02-2.18.3-3.13.82-.95-.52-2.03-.8-3.13-.82-1.27-.03-2.48.58-3.11 1.14C7.74 13.18 6.7 12.77 5.57 12.77c-1.42 0-2.92.66-3.95 2.01-1.34 1.78-1.24 3.99-.24 5.76 1.06 1.81 2.76 3.29 4.75 3.27 1.1-.02 2.18-.3 3.13-.82.95.52 2.03.8 3.13.82 1.27.03 2.48-.58 3.11-1.14.89.73 1.94 1.14 3.05 1.14 1.42 0 2.92-.66 3.95-2.01 1.34-1.78 1.24-3.99.24-5.76zm-6.6-1.38c.14-.45.36-.88.66-1.27.3-.39.66-.7 1.07-.93.04 1.1-.28 2.16-.91 3-.63.84-1.5 1.39-2.52 1.57-.28.01-.57-.02-.85-.02-.15.46-.4.89-.72 1.27-.33.39-.72.7-1.17.94-.03-1.09.28-2.15.91-2.99.63-.84 1.5-1.39 2.53-1.57z"
              />
            </svg>
            <div>
              <div class="text-xs">{{ $t('footer.downloadOnThe') }}</div>
              <div class="text-sm font-semibold">App Store</div>
            </div>
          </a>
          <a
            href="#"
            class="flex items-center gap-2 bg-surface-900 hover:bg-surface-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            <!-- Google Play Icon -->
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path
                d="M3.12 1.859c-.496.286-.71 1.015-.424 1.51L6.72 12 2.7 18.63c-.286.496-.07 1.225.424 1.51l.33.19c.496.286 1.225.07 1.51-.424L9.08 13.89l3.907 3.907c.36.36.86.53 1.35.53s.99-.17 1.35-.53l6.02-6.02c.36-.36.53-.86.53-1.35s-.17-.99-.53-1.35l-6.02-6.02c-.36-.36-.86-.53-1.35-.53s.99.17 1.35.53L9.08 10.11 4.96 4.091c-.286-.496-1.015-.71-1.51-.424l-.33.19z"
              />
            </svg>
            <div>
              <div class="text-xs">{{ $t('footer.getItOn') }}</div>
              <div class="text-sm font-semibold">Google Play</div>
            </div>
          </a>
        </div>
      </div>

      <!-- Main Grid Section -->
      <div class="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-12 pt-12">
        <!-- Column 1: Exchange -->
        <div>
          <h3 class="text-white font-semibold mb-5">{{ $t('footer.exchange') }}</h3>
          <ul class="space-y-3">
            <li>
              <a href="#" class="hover:text-white transition-colors">{{
                $t('footer.exchangeHome')
              }}</a>
            </li>
            <li>
              <a href="#" class="hover:text-white transition-colors">{{
                $t('footer.marginTrading')
              }}</a>
            </li>
            <li>
              <a href="#" class="hover:text-white transition-colors">{{
                $t('footer.derivativesTrading')
              }}</a>
            </li>
            <li>
              <a href="#" class="hover:text-white transition-colors">{{
                $t('footer.supercharger')
              }}</a>
            </li>
          </ul>
        </div>

        <!-- Column 2: Support -->
        <div>
          <h3 class="text-white font-semibold mb-5">{{ $t('footer.support') }}</h3>
          <ul class="space-y-3">
            <li>
              <a href="#" class="hover:text-white transition-colors">{{
                $t('footer.requestForm')
              }}</a>
            </li>
            <li>
              <a href="#" class="hover:text-white transition-colors">{{
                $t('footer.contactSupport')
              }}</a>
            </li>
            <li>
              <a href="#" class="hover:text-white transition-colors">{{ $t('footer.faq') }}</a>
            </li>
            <li>
              <a href="#" class="hover:text-white transition-colors">{{ $t('footer.security') }}</a>
            </li>
          </ul>
        </div>

        <!-- Column 3: Company -->
        <div>
          <h3 class="text-white font-semibold mb-5">{{ $t('footer.company') }}</h3>
          <ul class="space-y-3">
            <li>
              <a href="#" class="hover:text-white transition-colors">{{ $t('footer.aboutUs') }}</a>
            </li>
            <li>
              <a href="#" class="hover:text-white transition-colors">{{ $t('footer.careers') }}</a>
            </li>
            <li>
              <a href="#" class="hover:text-white transition-colors">{{ $t('footer.news') }}</a>
            </li>
            <li>
              <a href="#" class="hover:text-white transition-colors">{{ $t('footer.security') }}</a>
            </li>
            <li>
              <a href="#" class="hover:text-white transition-colors">{{
                $t('footer.community')
              }}</a>
            </li>
            <li>
              <a href="#" class="hover:text-white transition-colors">{{
                $t('footer.announcements')
              }}</a>
            </li>
          </ul>
        </div>

        <!-- Column 4: Resources -->
        <div>
          <h3 class="text-white font-semibold mb-5">{{ $t('footer.resources') }}</h3>
          <ul class="space-y-3">
            <li>
              <a href="#" class="hover:text-white transition-colors">{{
                $t('footer.downloads')
              }}</a>
            </li>
            <li>
              <a href="#" class="hover:text-white transition-colors">{{
                $t('footer.desktopApplication')
              }}</a>
            </li>
            <li>
              <a href="#" class="hover:text-white transition-colors">{{
                $t('footer.buyCrypto')
              }}</a>
            </li>
            <li>
              <a href="#" class="hover:text-white transition-colors">{{ $t('footer.referral') }}</a>
            </li>
            <li>
              <a href="#" class="hover:text-white transition-colors">{{
                $t('footer.listingTrading')
              }}</a>
            </li>
          </ul>
        </div>

        <!-- Column 5: Newsletter & Payments -->
        <div class="md:col-span-3 lg:col-span-1">
          <h3 class="text-white font-semibold mb-5">{{ $t('footer.newsletter') }}</h3>
          <form class="flex">
            <label for="email" class="sr-only">{{ $t('footer.enterYourEmail') }}</label>
            <input
              type="email"
              id="email"
              :placeholder="$t('footer.enterYourEmail')"
              class="flex-grow bg-surface-800 border border-surface-700 text-white px-4 py-3 rounded-l-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
            <button
              type="submit"
              :aria-label="$t('footer.subscribe')"
              class="bg-primary-600 hover:bg-primary-700 text-on-primary p-3 rounded-r-md"
            >
              <!-- Send Icon -->
              <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
              </svg>
            </button>
          </form>

          <h4 class="text-white font-semibold mt-10 mb-5">{{ $t('footer.weAcceptPayments') }}</h4>
          <div class="flex flex-wrap gap-4">
            <!-- PayPal -->
            <div class="bg-surface-800 p-3 rounded-lg flex items-center justify-center">
              <svg class="w-20 h-8" fill="currentColor" viewBox="0 0 86 25">
                <path
                  d="M22.51 7.62c0-1.21-.4-2.14-1.22-2.82-.82-.67-1.92-1-3.3-1H10.9c-.69 0-1.34.09-1.95.28-.61.19-1.17.47-1.68.85-.51.38-.93.84-1.28 1.37-.35.53-.52 1.1-.52 1.73 0 .63.17 1.2.52 1.73.35.53.77.99 1.28 1.37.51.38 1.07.66 1.68.85.61.19 1.26.28 1.95.28h3.9c.52 0 .98-.03 1.38-.08.4-.05.74-.12 1.03-.21.29-.09.53-.2.71-.34.19-.14.33-.3.42-.48.09-.18.14-.38.14-.61 0-.16-.03-.3-.08-.43-.05-.13-.13-.24-.23-.33-.1-.09-.22-.17-.37-.22-.15-.05-.33-.08-.53-.08h-2.22c-.22 0-.42.02-.6.05-.18.03-.33.08-.44.14-.11.06-.19.14-.24.23-.05.09-.08.2-.08.33 0 .2.06.35.19.46.13.11.3.16.52.16h.63c1.07 0 2.02-.13 2.85-.4.83-.27 1.5-.66 2.02-1.18.52-.52.88-1.13 1.08-1.84.2-.71.3-1.47.3-2.28zm-4.14 1.32c-.06.26-.14.5-.24.7-.1.2-.23.38-.37.53-.15.15-.3.28-.47.38-.17.1-.35.18-.54.23-.19.05-.38.08-.57.08h-.63c-.55 0-1.02-.09-1.41-.28-.39-.19-.7-.47-.92-.85-.22-.38-.33-.83-.33-1.37 0-.53.11-.99.33-1.37.22-.38.53-.68.92-.89.39-.21.86-.31 1.41-.31h.57c.32 0 .6.03.82.08.22.05.42.12.59.21.17.09.31.2.42.34.11.14.19.29.24.46.05.17.08.35.08.55 0 .3-.05.58-.14.83zM34.34 7.62c0-1.21-.4-2.14-1.22-2.82-.82-.67-1.92-1-3.3-1h-6.09c-.69 0-1.34.09-1.95.28-.61.19-1.17.47-1.68.85-.51.38-.93.84-1.28 1.37-.35.53-.52 1.1-.52 1.73 0 .63.17 1.2.52 1.73.35.53.77.99 1.28 1.37.51.38 1.07.66 1.68.85.61.19 1.26.28 1.95.28h3.9c.52 0 .98-.03 1.38-.08.4-.05.74-.12 1.03-.21.29-.09.53-.2.71-.34.19-.14.33-.3.42-.48.09-.18.14-.38.14-.61 0-.16-.03-.3-.08-.43-.05-.13-.13-.24-.23-.33-.1-.09-.22-.17-.37-.22-.15-.05-.33-.08-.53-.08h-2.22c-.22 0-.42.02-.6.05-.18.03-.33.08-.44.14-.11.06-.19.14-.24.23-.05.09-.08.2-.08.33 0 .2.06.35.19.46.13.11.3.16.52.16h.63c1.07 0 2.02-.13 2.85-.4.83-.27 1.5-.66 2.02-1.18.52-.52.88-1.13 1.08-1.84.2-.71.3-1.47.3-2.28zm-4.14 1.32c-.06.26-.14.5-.24.7-.1.2-.23.38-.37.53-.15.15-.3.28-.47.38-.17.1-.35.18-.54.23-.19.05-.38.08-.57.08h-.63c-.55 0-1.02-.09-1.41-.28-.39-.19-.7-.47-.92-.85-.22-.38-.33-.83-.33-1.37 0-.53.11-.99.33-1.37.22-.38.53-.68.92-.89.39-.21.86-.31 1.41-.31h.57c.32 0 .6.03.82.08.22.05.42.12.59.21.17.09.31.2.42.34.11.14.19.29.24.46.05.17.08.35.08.55 0 .3-.05.58-.14.83zM40.24 4.07h-3.32v6.86h-2.1v-6.86h-3.32V2.21h8.74v1.86zM50.22 4.07h-3.32v6.86h-2.1v-6.86h-3.32V2.21h8.74v1.86zM54.13 4.07l-2.02 5.03-2.02-5.03h-2.29l3.24 7.64h.16l3.24-7.64h-2.31zM60.67 7.72c0-1.29-.44-2.27-1.32-2.94-.88-.67-2.02-1-3.41-1h-2.92v6.86h2.1V8.58h.82c.58 0 1.07.08 1.47.23.4.15.71.39.92.7.21.31.32.7.32 1.15 0 .4-.09.76-.28 1.08-.19.32-.47.57-.84.75.37.15.68.39.92.7.24.31.37.7.37 1.15 0 .5-.13.93-.4 1.3-.27.37-.64.66-1.12.87s-1.03.31-1.65.31h-1.47v1.86h1.61c.98 0 1.83-.17 2.55-.52.72-.35 1.28-.84 1.68-1.47.4-.63.6-1.37.6-2.23 0-.5-.1-.96-.3-1.37-.2-.41-.5-.76-.9-1.04.37-.25.66-.56.88-.93.22-.37.33-.8.33-1.29zm-4.32-.97h.82c.38 0 .7.05 1 .16s.5.28.62.52c.12.24.19.52.19.85 0 .38-.08.7-.24 1-.16.3-.42.52-.78.67h-1.61V6.75zM72.1 4.07h-2.04l-3.24 7.64h2.29l.6-1.58h3.38l.6 1.58h2.29l-3.24-7.64zm-.9 4.3l1.32-3.41 1.32 3.41h-2.64zM77.12 7.62c0-1.21-.4-2.14-1.22-2.82-.82-.67-1.92-1-3.3-1h-6.09c-.69 0-1.34.09-1.95.28-.61.19-1.17.47-1.68.85-.51.38-.93.84-1.28 1.37-.35.53-.52 1.1-.52 1.73 0 .63.17 1.2.52 1.73.35.53.77.99 1.28 1.37.51.38 1.07.66 1.68.85.61.19 1.26.28 1.95.28h3.9c.52 0 .98-.03 1.38-.08.4-.05.74-.12 1.03-.21.29-.09.53-.2.71-.34.19-.14.33-.3.42-.48.09-.18.14-.38.14-.61 0-.16-.03-.3-.08-.43-.05-.13-.13-.24-.23-.33-.1-.09-.22-.17-.37-.22-.15-.05-.33-.08-.53-.08h-2.22c-.22 0-.42.02-.6.05-.18.03-.33.08-.44.14-.11.06-.19.14-.24.23-.05.09-.08.2-.08.33 0 .2.06.35.19.46.13.11.3.16.52.16h.63c1.07 0 2.02-.13 2.85-.4.83-.27 1.5-.66 2.02-1.18.52-.52.88-1.13 1.08-1.84.2-.71.3-1.47.3-2.28zm-4.14 1.32c-.06.26-.14.5-.24.7-.1.2-.23.38-.37.53-.15.15-.3.28-.47.38-.17.1-.35.18-.54.23-.19.05-.38.08-.57.08h-.63c-.55 0-1.02-.09-1.41-.28-.39-.19-.7-.47-.92-.85-.22-.38-.33-.83-.33-1.37 0-.53.11-.99.33-1.37.22-.38.53-.68.92-.89.39-.21.86-.31 1.41-.31h.57c.32 0 .6.03.82.08.22.05.42.12.59.21.17.09.31.2.42.34.11.14.19.29.24.46.05.17.08.35.08.55 0 .3-.05.58-.14.83z"
                />
              </svg>
            </div>
            <!-- Mastercard -->
            <div class="bg-surface-800 p-3 rounded-lg flex items-center justify-center">
              <svg class="w-12 h-8" viewBox="0 0 38 24">
                <path
                  d="M34.6 10.3H3.4C1.5 10.3 0 11.9 0 13.8v6.7c0 1.9 1.5 3.4 3.4 3.4h31.2c1.9 0 3.4-1.5 3.4-3.4v-6.7c0-1.9-1.5-3.4-3.4-3.4z"
                  fill="#303030"
                />
                <path
                  d="M16.5 22.2c-4.4 0-8-3.6-8-8s3.6-8 8-8 8 3.6 8 8-3.6 8-8 8zm0-14c-3.3 0-6 2.7-6 6s2.7 6 6 6 6-2.7 6-6-2.7-6-6-6z"
                  fill="#F8F8F8"
                />
                <path
                  d="M21.5 22.2c4.4 0 8-3.6 8-8s-3.6-8-8-8-8 3.6-8 8 3.6 8 8 8zm0-14c3.3 0 6 2.7 6 6s-2.7 6-6 6-6-2.7-6-6 2.7-6 6-6z"
                  fill="#F8F8F8"
                />
                <path
                  d="M12.9 14.2c0 3.3 2.7 6 6 6s6-2.7 6-6-2.7-6-6-6-6 2.7-6 6z"
                  fill="#F8F8F8"
                />
              </svg>
            </div>
            <!-- Bitcoin -->
            <div class="bg-surface-800 p-3 rounded-lg flex items-center justify-center">
              <svg class="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                <path
                  d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-12h2v2h-2v-2zm-1 4h-1.5c-.28 0-.5.22-.5.5v1c0 .28.22.5.5.5h.5v2h-1.5c-.28 0-.5.22-.5.5v1c0 .28.22.5.5.5h2.5v2h1v-2h1.5c.28 0 .5-.22.5-.5v-1c0-.28-.22-.5-.5-.5h-.5v-2h1.5c.28 0 .5-.22.5-.5v-1c0-.28-.22-.5-.5-.5h-2.5V8h-1v4zm1.5 3h.5v1h-.5v-1zm-.5-2h-.5v1h.5v-1z"
                />
              </svg>
            </div>
            <!-- Visa/Card -->
            <div class="bg-surface-800 p-3 rounded-lg flex items-center justify-center">
              <svg class="w-12 h-8" fill="none" viewBox="0 0 40 25">
                <path
                  d="M0 3.125C0 1.4 1.4 0 3.125 0h33.75C38.6 0 40 1.4 40 3.125v18.75C40 23.6 38.6 25 36.875 25H3.125C1.4 25 0 23.6 0 21.875V3.125z"
                  fill="#303030"
                />
                <path
                  d="M0 4C0 2.34315 1.34315 1 3 1h34c1.6569 0 3 1.34315 3 3v2.5H0V4z"
                  fill="#F8F8F8"
                />
                <rect x="4" y="16" width="8" height="3" rx="1.5" fill="#F8F8F8" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      <!-- Bottom Bar: Copyright, Links, Socials -->
      <div
        class="flex flex-col md:flex-row justify-between items-center gap-6 mt-16 pt-8 border-t border-surface-800"
      >
        <!-- Copyright -->
        <div class="text-sm text-center md:text-left">
          © {{ currentYear }} {{ siteName }}. {{ $t('footer.allRightsReserved') }}
        </div>

        <!-- Legal Links -->
        <div class="flex gap-6 text-sm">
          <a href="#" class="hover:text-white transition-colors">{{ $t('footer.privacy') }}</a>
          <a href="#" class="hover:text-white transition-colors">{{ $t('footer.terms') }}</a>
          <a href="#" class="hover:text-white transition-colors">{{ $t('footer.sitemap') }}</a>
        </div>

        <!-- Social Media Icons -->
        <div class="flex gap-5">
          <a href="#" class="hover:text-white transition-colors" aria-label="Facebook">
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path
                fill-rule="evenodd"
                d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z"
                clip-rule="evenodd"
              />
            </svg>
          </a>
          <a href="#" class="hover:text-white transition-colors" aria-label="Instagram">
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path
                fill-rule="evenodd"
                d="M12.315 2c2.43 0 2.784.013 3.808.06 1.064.049 1.791.218 2.427.465a4.902 4.902 0 011.772 1.153 4.902 4.902 0 011.153 1.772c.247.636.416 1.363.465 2.427.048 1.024.06 1.378.06 3.808s-.012 2.784-.06 3.808c-.049 1.064-.218 1.791-.465 2.427a4.902 4.902 0 01-1.153 1.772 4.902 4.902 0 01-1.772 1.153c-.636.247-1.363.416-2.427.465-1.024.048-1.378.06-3.808.06s-2.784-.012-3.808-.06c-1.064-.049-1.791-.218-2.427-.465a4.902 4.902 0 01-1.772-1.153 4.902 4.902 0 01-1.153-1.772c-.247-.636-.416-1.363-.465-2.427-.048-1.024-.06-1.378-.06-3.808s.012-2.784.06-3.808c.049-1.064.218-1.791.465-2.427a4.902 4.902 0 011.153-1.772A4.902 4.902 0 015.49 2.525c.636-.247 1.363-.416 2.427-.465C8.93 2.013 9.284 2 12.315 2zm0 1.623c-2.403 0-2.72.01-3.667.053-1.002.046-1.503.21-1.898.37C6.01 4.28 5.48 4.54 5.0 5.0s-.72 1.01-.87 1.745c-.16 3.95-.32 8.94-.37 18.98-.043 9.47-.053 12.67-.053 36.67s.01 2.72.053 3.667c.046 1.002.21 1.503.37 1.898.28.74.54 1.27.99 1.74s1.01.72 1.745.87c.395.16.896.32 1.898.37.947.043 1.264.053 3.667.053s2.72-.01 3.667-.053c1.002-.046 1.503-.21 1.898-.37.74-.28 1.27-.54 1.74-.99.46-.46.72-1.01.87-1.74.16-.395.32-.896.37-1.898.043-.947.053-1.264.053-3.667s-.01-2.72-.053-3.667c-.046-1.002-.21-1.503-.37-1.898-.28-.74-.54-1.27-.99-1.74s-1.01-.72-1.74-.87c-.395-.16-.896-.32-1.898-.37C15.035 3.633 14.715 3.623 12.315 3.623zm0 4.288a6.088 6.088 0 100 12.176 6.088 6.088 0 000-12.176zm0 9.88a3.792 3.792 0 110-7.584 3.792 3.792 0 010 7.584zM17.805 6.11a1.44 1.44 0 100 2.88 1.44 1.44 0 000-2.88z"
                clip-rule="evenodd"
              />
            </svg>
          </a>
          <a href="#" class="hover:text-white transition-colors" aria-label="YouTube">
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path
                d="M21.58 7.19c-.23-.86-.9-1.52-1.76-1.76C18.26 5 12 5 12 5s-6.26 0-7.82.43c-.86.23-1.52.9-1.76 1.76C2 8.75 2 12 2 12s0 3.25.42 4.81c.23.86.9 1.52 1.76 1.76C5.74 19 12 19 12 19s6.26 0 7.82-.43c.86-.23 1.52-.9 1.76-1.76C22 15.25 22 12 22 12s0-3.25-.42-4.81zM9.54 15.58V8.42L15.6 12l-6.06 3.58z"
              />
            </svg>
          </a>
          <a href="#" class="hover:text-white transition-colors" aria-label="Twitter">
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path
                d="M22.46 6c-.64.28-1.32.47-2.03.56.73-.44 1.29-1.14 1.55-1.96-.69.41-1.45.7-2.26.86-.65-.69-1.57-1.12-2.59-1.12-1.96 0-3.55 1.59-3.55 3.55 0 .28.03.55.09.81-2.95-.15-5.57-1.56-7.32-3.71-.3.52-.48 1.13-.48 1.77 0 1.23.63 2.32 1.58 2.95-.58-.02-1.13-.18-1.61-.44v.04c0 1.72 1.22 3.16 2.85 3.49-.3.08-.61.12-.94.12-.23 0-.45-.02-.67-.06.45 1.41 1.76 2.44 3.31 2.47-1.21.95-2.74 1.52-4.4 1.52-.29 0-.57-.02-.85-.05C3.81 18.17 5.75 19 7.84 19c7.01 0 10.84-5.8 10.84-10.84 0-.16-.01-.33-.02-.49.75-.54 1.39-1.22 1.9-1.98z"
              />
            </svg>
          </a>
          <a href="#" class="hover:text-white transition-colors" aria-label="LinkedIn">
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path
                d="M19 3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-11 15H5v-9h3v9zm-1.5-10.26c-.97 0-1.75-.79-1.75-1.76s.78-1.76 1.75-1.76 1.75.79 1.75 1.76-.78 1.76-1.75 1.76zM19 18h-3v-4.5c0-1.07-.02-2.44-1.5-2.44-1.5 0-1.73 1.17-1.73 2.36V18h-3v-9h2.88v1.32h.04c.4-.76 1.37-1.56 2.84-1.56 3.03 0 3.59 1.99 3.59 4.58V18z"
              />
            </svg>
          </a>
        </div>
      </div>
    </div>
  </footer>
</template>

<style scoped>
/* No additional styles are needed as Tailwind is used. */
</style>
