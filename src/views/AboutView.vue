<script setup>
import { useIsDesktop } from '@/composables/useBreakpoint'

// text pulled/adapted from the screenshot
const aboutTitle = 'About us'
const aboutLead = 'Blue Corporate — it is a new level trading platform.'
const aboutBody =
  "Our team launched the project in 2019, but has already managed to declare itself. Each of our developers is a specialist of the highest level with many years of experience. Some of them gave more than 10 years of their life to upgrade their development skills, and the team's total experience is 200 years. This experience helped us to find the best mechanisms to create a modern platform."

const bottomTitle = 'We want everyone to be able to fulfill their desires and opportunities.'
const bottomBody =
  'Our team has created not just another project for traders. First of all, we developed a platform for the widest possible audience. For people who want to learn how to use advanced financial instruments and develop their financial skills.\n\nSpeaking of tools. Blue Corporate provides over 400 free tools to each client so that you can trade and earn money the way you like. Choose any assets: currency quotes, stocks, majors, metals, oil or gas, as well as the main trend of recent years — cryptocurrencies.'

// ---------------------------------------------------------------------------
// Design v2 — presentation only. The texts are the constants above.
// ---------------------------------------------------------------------------
const isDesktop = useIsDesktop()
const bottomParagraphs = bottomBody.split('\n\n')
const ASSET_ROWS = 6
</script>

<template>
  <div class="ab ds-page" :class="{ 'is-desk': isDesktop }">
    <!-- About -->
    <section class="ab-top">
      <div class="ab-intro ds-rise" style="--i: 0">
        <h1 class="ab-eyebrow">{{ aboutTitle }}</h1>
        <h2 class="ab-lead">{{ aboutLead }}</h2>
        <p class="ab-body">{{ aboutBody }}</p>
      </div>

      <!-- 2019 → 2020 -->
      <div class="ds-card ab-year ds-rise" style="--i: 1" aria-hidden="true">
        <span class="ab-flag"><i class="ph-fill ph-flag-pennant"></i></span>
        <b class="ab-year-big">2019</b>
        <div class="ab-line">
          <span class="ab-dot is-main"></span>
          <span class="ab-dash"></span>
          <span class="ab-dot"></span>
          <span class="ab-year-small">2020</span>
        </div>
        <div class="ab-brand">
          <span class="ab-mark">Q</span>
          <span class="ab-brand-name">Blue Corporate</span>
        </div>
      </div>
    </section>

    <!-- Tools -->
    <section class="ab-bottom">
      <div class="ds-card ab-assets ds-rise" style="--i: 2" aria-hidden="true">
        <div class="ab-badge">
          <b>200+</b>
          <span>Assets</span>
        </div>
        <div class="ab-table">
          <div class="ab-tr ab-th">
            <span>Name</span>
            <span>24h changing</span>
            <span>Rate of return</span>
          </div>
          <div v-for="n in ASSET_ROWS" :key="n" class="ab-tr">
            <span class="ab-pair"><span class="ab-coin"></span>GBP / USD</span>
            <span class="ds-up">3.45%</span>
            <span>80%</span>
          </div>
        </div>
      </div>

      <div class="ab-copy ds-rise" style="--i: 3">
        <h3 class="ab-title">{{ bottomTitle }}</h3>
        <p v-for="(paragraph, i) in bottomParagraphs" :key="i" class="ab-body">{{ paragraph }}</p>
        <button type="button" class="ds-btn ds-btn-primary ds-btn-lg ab-cta">
          <span class="ds-btn-label">Contact us</span>
          <i class="ph ph-arrow-right ds-flip-rtl"></i>
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* ======================== App layout ======================== */
.ab {
  display: flex;
  flex-direction: column;
  gap: 28px;
  padding-inline: var(--gutter);
}
.ab:not(.is-desk) {
  padding-top: 18px;
}
.ab-top,
.ab-bottom {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.ab-eyebrow {
  font-size: 32px;
  font-weight: 650;
  letter-spacing: -0.028em;
  line-height: 1.1;
}
.ab-lead {
  margin-top: 12px;
  font-size: 18px;
  font-weight: 600;
  line-height: 1.35;
}
.ab-body {
  margin-top: 12px;
  font-size: 14.5px;
  line-height: 1.65;
  color: var(--text-2);
}

/* 2019 card */
.ab-year {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 20px;
  background:
    radial-gradient(circle at 85% 0%, var(--accent-soft), transparent 60%), var(--bg-raised);
}
.ab-flag {
  width: 52px;
  height: 52px;
  display: grid;
  place-items: center;
  border-radius: 16px;
  background: var(--accent);
  color: var(--on-accent);
  font-size: 26px;
}
.ab-year-big {
  font-size: 34px;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1;
}
.ab-line {
  display: flex;
  align-items: center;
  gap: 8px;
  direction: ltr;
}
.ab-dot {
  flex: none;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 2px solid var(--line-strong);
}
.ab-dot.is-main {
  width: 14px;
  height: 14px;
  border: 0;
  background: var(--accent);
}
.ab-dash {
  flex: 1;
  border-top: 1.5px dashed var(--line-strong);
}
.ab-year-small {
  font-size: 12.5px;
  color: var(--text-3);
}
.ab-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-top: 4px;
}
.ab-mark {
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  border-radius: 12px;
  background: var(--text);
  color: var(--bg);
  font-weight: 700;
  font-size: 19px;
}
.ab-brand-name {
  font-size: 18px;
  font-weight: 620;
}

/* 200+ assets card */
.ab-assets {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 18px;
}
.ab-badge {
  width: 104px;
  height: 104px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: var(--accent-soft);
  color: var(--accent-text);
}
.ab-badge b {
  font-size: 26px;
  font-weight: 700;
  line-height: 1;
}
.ab-badge span {
  margin-top: 4px;
  font-size: 13px;
  font-weight: 550;
}
.ab-table {
  overflow: hidden;
  border-radius: var(--r-tile);
  border: 1px solid var(--line);
  direction: ltr;
}
.ab-tr {
  display: grid;
  grid-template-columns: 1.2fr 1fr 1fr;
  gap: 10px;
  align-items: center;
  padding: 10px 14px;
  font-size: 13px;
}
.ab-tr + .ab-tr {
  border-top: 1px solid var(--line);
}
.ab-th {
  background: var(--fill);
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text-3);
}
.ab-pair {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 550;
}
.ab-coin {
  flex: none;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--accent), var(--fill-strong));
}

.ab-title {
  font-size: 24px;
  font-weight: 650;
  letter-spacing: -0.02em;
  line-height: 1.2;
}
.ab-copy .ab-body {
  margin-top: 14px;
}
.ab-cta {
  margin-top: 22px;
}

/* ======================== Website layout ======================== */
.ab.is-desk {
  gap: 56px;
  max-width: 1180px;
  padding-inline: 28px;
}
.ab.is-desk .ab-top {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(280px, 0.6fr);
  align-items: center;
  gap: 56px;
}
.ab.is-desk .ab-eyebrow {
  font-size: 44px;
}
.ab.is-desk .ab-lead {
  font-size: 21px;
}
.ab.is-desk .ab-body {
  font-size: 16px;
}
.ab.is-desk .ab-year {
  justify-self: end;
  width: 280px;
  min-height: 310px;
  padding: 26px 24px;
}
.ab.is-desk .ab-brand {
  margin-top: auto;
}
.ab.is-desk .ab-bottom {
  display: grid;
  grid-template-columns: minmax(300px, 0.8fr) minmax(0, 1.1fr);
  align-items: center;
  gap: 48px;
  padding-top: 48px;
  border-top: 1px solid var(--line);
}
.ab.is-desk .ab-title {
  font-size: 32px;
}
</style>
