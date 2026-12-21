<script setup>
import { computed } from 'vue'
import { useSiteSettingsStore } from '@/stores/siteSettings'
import { useBrandLogo } from '@/composables/useBrandLogo'

const siteSettingsStore = useSiteSettingsStore()

const siteName = computed(() => siteSettingsStore.siteName)
// Logo follows the active theme (dark logo in dark themes, light logo in light).
const { logoSrc: logoUrl } = useBrandLogo()
const currentYear = computed(() => new Date().getFullYear())

// ---- Design v2 (presentation only): same links and labels as before ----
const brandLetter = computed(() => (siteName.value || '').trim().charAt(0).toUpperCase())

const downloads = [
  { icon: 'ph-windows-logo', top: 'footer.downloadPcClient', name: 'Windows' },
  { icon: 'ph-apple-logo', top: 'footer.downloadForThe', name: 'MacOS' },
  { icon: 'ph-app-store-logo', top: 'footer.downloadOnThe', name: 'App Store' },
  { icon: 'ph-google-play-logo', top: 'footer.getItOn', name: 'Google Play' },
]

const columns = [
  {
    title: 'footer.exchange',
    links: [
      'footer.exchangeHome',
      'footer.marginTrading',
      'footer.derivativesTrading',
      'footer.supercharger',
    ],
  },
  {
    title: 'footer.support',
    links: ['footer.requestForm', 'footer.contactSupport', 'footer.faq', 'footer.security'],
  },
  {
    title: 'footer.company',
    links: [
      'footer.aboutUs',
      'footer.careers',
      'footer.news',
      'footer.security',
      'footer.community',
      'footer.announcements',
    ],
  },
  {
    title: 'footer.resources',
    links: [
      'footer.downloads',
      'footer.desktopApplication',
      'footer.buyCrypto',
      'footer.referral',
      'footer.listingTrading',
    ],
  },
]

const payments = [
  { icon: 'ph-paypal-logo', label: 'PayPal' },
  { icon: 'ph-credit-card', label: 'Mastercard' },
  { icon: 'ph-currency-btc', label: 'Bitcoin' },
  { icon: 'ph-credit-card', label: 'Visa' },
]

const socials = [
  { icon: 'ph-facebook-logo', label: 'Facebook' },
  { icon: 'ph-instagram-logo', label: 'Instagram' },
  { icon: 'ph-youtube-logo', label: 'YouTube' },
  { icon: 'ph-x-logo', label: 'Twitter' },
  { icon: 'ph-linkedin-logo', label: 'LinkedIn' },
]
</script>

<template>
  <footer class="ds-footer ft">
    <div class="ft-in">
      <!-- Top: brand and download links -->
      <div class="ft-top">
        <a href="#" class="ft-brand">
          <img v-if="logoUrl" :src="logoUrl" :alt="siteName" class="ft-logo" />
          <span v-else class="ds-brand-mark" aria-hidden="true">{{ brandLetter }}</span>
          <span class="ft-brand-name">{{ siteName }}</span>
        </a>

        <div class="ft-downloads">
          <a v-for="d in downloads" :key="d.name" href="#" class="ft-download">
            <i :class="['ph-fill', d.icon]"></i>
            <span>
              <span class="ft-download-top">{{ $t(d.top) }}</span>
              <span class="ft-download-name">{{ d.name }}</span>
            </span>
          </a>
        </div>
      </div>

      <!-- Link columns, newsletter and payments -->
      <div class="ft-grid">
        <div v-for="col in columns" :key="col.title" class="ft-col">
          <h3 class="ft-heading">{{ $t(col.title) }}</h3>
          <ul class="ft-links">
            <li v-for="(link, i) in col.links" :key="link + i">
              <a href="#" class="ft-link">{{ $t(link) }}</a>
            </li>
          </ul>
        </div>

        <div class="ft-col ft-newsletter">
          <h3 class="ft-heading">{{ $t('footer.newsletter') }}</h3>
          <form class="ft-form">
            <label for="email" class="sr-only">{{ $t('footer.enterYourEmail') }}</label>
            <div class="ds-input-wrap ft-input">
              <i class="ph ph-envelope-simple"></i>
              <input
                type="email"
                id="email"
                class="ds-input"
                :placeholder="$t('footer.enterYourEmail')"
              />
              <button
                type="submit"
                class="ds-icon-btn ds-sm ft-submit"
                :aria-label="$t('footer.subscribe')"
              >
                <i class="ph ph-paper-plane-right ds-flip-rtl"></i>
              </button>
            </div>
          </form>

          <h4 class="ft-heading ft-heading-sub">{{ $t('footer.weAcceptPayments') }}</h4>
          <div class="ft-payments">
            <span
              v-for="p in payments"
              :key="p.label"
              class="ft-payment"
              :title="p.label"
              :aria-label="p.label"
              role="img"
            >
              <i :class="['ph', p.icon]"></i>
            </span>
          </div>
        </div>
      </div>

      <!-- Bottom: copyright, legal links and socials -->
      <div class="ft-bottom">
        <div class="ft-copy">
          © {{ currentYear }} {{ siteName }}. {{ $t('footer.allRightsReserved') }}
        </div>

        <div class="ft-legal">
          <a href="#" class="ft-link">{{ $t('footer.privacy') }}</a>
          <a href="#" class="ft-link">{{ $t('footer.terms') }}</a>
          <a href="#" class="ft-link">{{ $t('footer.sitemap') }}</a>
        </div>

        <div class="ft-socials">
          <a
            v-for="s in socials"
            :key="s.label"
            href="#"
            class="ds-icon-btn ds-sm ft-social"
            :aria-label="s.label"
          >
            <i :class="['ph', s.icon]"></i>
          </a>
        </div>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.ft {
  margin-top: 48px;
  background: var(--bg-raised);
  border-top: 1px solid var(--line);
  color: var(--text-2);
  font-size: 14px;
}
.ft-in {
  max-width: 1280px;
  margin: 0 auto;
  padding: 48px var(--gutter) 32px;
}
@media (min-width: 1024px) {
  .ft-in {
    padding: 56px 32px 32px;
  }
}

/* Top */
.ft-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding-bottom: 32px;
  border-bottom: 1px solid var(--line);
}
.ft-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--text);
}
.ft-logo {
  height: 36px;
  width: auto;
}
.ft-brand-name {
  font-size: 22px;
  font-weight: 650;
  letter-spacing: -0.02em;
}
.ft-downloads {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.ft-download {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 48px;
  padding-inline: 14px 18px;
  border-radius: var(--r-pill);
  background: var(--fill);
  color: var(--text);
  transition:
    background-color var(--d-fast) ease,
    transform var(--d-press) var(--ease-out);
}
.ft-download:hover {
  background: var(--fill-strong);
}
.ft-download:active {
  transform: scale(0.97);
}
.ft-download > i {
  font-size: 22px;
}
.ft-download-top {
  display: block;
  font-size: 11px;
  color: var(--text-3);
  line-height: 1.2;
}
.ft-download-name {
  display: block;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.25;
}

/* Grid */
.ft-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 32px 24px;
  padding-top: 36px;
}
.ft-newsletter {
  grid-column: 1 / -1;
}
@media (min-width: 768px) {
  .ft-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
@media (min-width: 1024px) {
  .ft-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr)) minmax(260px, 1.4fr);
  }
  .ft-newsletter {
    grid-column: auto;
  }
}
.ft-heading {
  margin-bottom: 14px;
  font-size: 14px;
  font-weight: 620;
  color: var(--text);
}
.ft-heading-sub {
  margin-top: 26px;
}
.ft-links {
  display: grid;
  gap: 10px;
}
.ft-link {
  color: var(--text-2);
  transition: color var(--d-fast) ease;
}
.ft-link:hover {
  color: var(--text);
}
.ft-input {
  min-height: 50px;
  padding-inline-end: 6px;
}
.ft-input .ds-input {
  height: 46px;
  font-size: 15px;
}
.ft-submit {
  background: var(--accent);
  color: var(--on-accent);
}
.ft-payments {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.ft-payment {
  width: 52px;
  height: 36px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  background: var(--fill);
  color: var(--text-2);
  font-size: 22px;
}

/* Bottom */
.ft-bottom {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px 24px;
  margin-top: 40px;
  padding-top: 24px;
  border-top: 1px solid var(--line);
  font-size: 13px;
}
.ft-copy {
  color: var(--text-3);
}
.ft-legal {
  display: flex;
  gap: 20px;
}
.ft-socials {
  display: flex;
  gap: 4px;
}
.ft-social {
  color: var(--text-2);
}
.ft-social:hover {
  color: var(--text);
}
</style>
