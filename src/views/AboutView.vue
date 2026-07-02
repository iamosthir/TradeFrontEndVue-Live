<script setup>
import Divider from 'primevue/divider'
import Button from 'primevue/button'

// text pulled/adapted from the screenshot
const aboutTitle = 'About us'
const aboutLead = 'Blue Corporate — it is a new level trading platform.'
const aboutBody =
  "Our team launched the project in 2019, but has already managed to declare itself. Each of our developers is a specialist of the highest level with many years of experience. Some of them gave more than 10 years of their life to upgrade their development skills, and the team's total experience is 200 years. This experience helped us to find the best mechanisms to create a modern platform."

const bottomTitle = 'We want everyone to be able to fulfill their desires and opportunities.'
const bottomBody =
  'Our team has created not just another project for traders. First of all, we developed a platform for the widest possible audience. For people who want to learn how to use advanced financial instruments and develop their financial skills.\n\nSpeaking of tools. Blue Corporate provides over 400 free tools to each client so that you can trade and earn money the way you like. Choose any assets: currency quotes, stocks, majors, metals, oil or gas, as well as the main trend of recent years — cryptocurrencies.'
</script>

<template>
  <div class="auth_page_bg py-10">
    <div class="about-shell">
      <!-- TOP SECTION -->
      <section class="top-row">
        <!-- Left: copy -->
        <div class="intro-copy">
          <h1 class="eyebrow">{{ aboutTitle }}</h1>
          <h2 class="lead">{{ aboutLead }}</h2>
          <p class="body">
            {{ aboutBody }}
          </p>
        </div>

        <!-- Right: 2019 timeline card -->
        <div class="year-card">
          <div class="year-inner">
            <div class="flag">
              <span class="flag-icon" />
              <span class="flag-text">2019</span>
            </div>

            <div class="connector">
              <span class="dot main" />
              <span class="dashed" />
              <span class="dot sub" />
              <span class="year-small">2020</span>
            </div>

            <div class="brand">
              <span class="logo-mark">Q</span>
              <span class="brand-name">Blue Corporate</span>
            </div>
          </div>
        </div>
      </section>

      <Divider class="divider" />

      <!-- BOTTOM SECTION -->
      <section class="bottom-row">
        <!-- Left: "200+ assets" card mock -->
        <div class="assets-block">
          <div class="assets-card">
            <header class="assets-header">
              <div class="badge-big">
                <span class="big">200+</span>
                <span class="small">Assets</span>
              </div>
            </header>

            <div class="assets-table">
              <div class="table-head">
                <span>Name</span>
                <span>24h changing</span>
                <span>Rate of return</span>
              </div>

              <div class="table-row" v-for="pair in 6" :key="pair">
                <span class="pair">
                  <span class="flag-circle" />
                  <span>GBP / USD</span>
                </span>
                <span class="change up">3.45%</span>
                <span class="rate">80%</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Right: text block -->
        <div class="bottom-copy px-4 py-6 rounded">
          <h3 class="bottom-title">{{ bottomTitle }}</h3>
          <p class="bottom-body">
            <!-- keep line breaks from text -->
            <span v-for="(p, i) in bottomBody.split('\n\n')" :key="i">
              {{ p }}
              <br v-if="i !== bottomBody.split('\n\n').length - 1" />
              <br v-if="i !== bottomBody.split('\n\n').length - 1" />
            </span>
          </p>

          <Button label="Contact us" icon="pi pi-arrow-right" iconPos="right" class="cta" />
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.auth_page_bg {
  @apply bg-gradient-to-br from-surface-900 via-surface-800 to-surface-900;
  /* Make sure this path is correct relative to your CSS file */
  background-image: url(../assets/img/bg/bg-sing-form.png);
}
/* page bg like screenshot: deep gray/blue tone */
.about-page {
  min-height: 100vh;
  background: #141824;
  background-image:
    radial-gradient(circle at 20% 20%, rgba(255, 255, 255, 0.03), transparent 50%),
    radial-gradient(circle at 80% 30%, rgba(245, 54, 92, 0.05), transparent 50%);
  padding: 4rem 1.5rem 5rem;
}

/* centered shell */
.about-shell {
  max-width: 1180px;
  margin: 0 auto;
}

/* TOP ROW */
.top-row {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(280px, 0.6fr);
  gap: 3.5rem;
  align-items: center;
}

.intro-copy .eyebrow {
  font-size: 2.5rem;
  font-weight: 700;
  color: #ffffff;
  margin-bottom: 1rem;
}

.intro-copy .lead {
  font-size: 1.25rem;
  font-weight: 600;
  color: #ffffff;
  margin-bottom: 1.25rem;
}

.intro-copy .body {
  color: rgba(226, 232, 255, 0.7);
  line-height: 1.6;
  font-size: 1rem;
}

/* 2019 CARD */
.year-card {
  display: flex;
  justify-content: flex-end;
}

.year-inner {
  position: relative;
  background:
    radial-gradient(circle at 50% 10%, rgba(254, 52, 94, 0.28), rgba(14, 16, 24, 0.1)),
    rgba(10, 9, 15, 0.6);
  border: 1px solid rgba(252, 70, 107, 0.35);
  border-radius: 1.5rem;
  width: 260px;
  height: 310px;
  backdrop-filter: blur(10px);
  padding: 1.5rem 1.25rem;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  box-shadow: 0 14px 55px rgba(0, 0, 0, 0.25);
}

.flag {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.75rem;
}

.flag-icon {
  width: 68px;
  height: 68px;
  background: linear-gradient(155deg, #f4375a 0%, #942630 90%);
  display: inline-block;
  clip-path: polygon(0 0, 100% 50%, 0 100%);
  border-radius: 1rem 0 0 1rem;
  position: relative;
  box-shadow: 0 10px 25px rgba(244, 55, 90, 0.25);
}

.flag-text {
  font-size: 1rem;
  font-weight: 500;
  color: rgba(242, 242, 242, 0.9);
}

.connector {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.connector .dot {
  width: 16px;
  height: 16px;
  border-radius: 9999px;
  background: transparent;
  border: 3px solid #ffffff;
  opacity: 0.9;
}

.connector .dot.main {
  background: #ffffff;
}

.connector .dashed {
  flex: 1;
  height: 1px;
  border-top: 1px dashed rgba(255, 255, 255, 0.3);
}

.connector .dot.sub {
  width: 12px;
  height: 12px;
  border: 2px solid rgba(255, 255, 255, 0.35);
}

.connector .year-small {
  font-size: 0.75rem;
  color: rgba(252, 252, 252, 0.5);
  margin-left: 0.25rem;
}

.brand {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: auto;
}

.logo-mark {
  width: 42px;
  height: 42px;
  border-radius: 1rem;
  background: linear-gradient(140deg, #f7445f 0%, #690f40 100%);
  display: grid;
  place-items: center;
  font-weight: 700;
  color: #fff;
  font-size: 1.25rem;
}

.brand-name {
  font-weight: 600;
  color: #fff;
  font-size: 1.25rem;
}

/* divider like in screenshot */
.divider {
  margin: 3.5rem 0 3.5rem;
  border-color: rgba(255, 255, 255, 0.025);
}

/* BOTTOM ROW */
.bottom-row {
  display: grid;
  grid-template-columns: minmax(300px, 0.8fr) minmax(0, 1.1fr);
  gap: 3rem;
  align-items: stretch;
}

/* left bottom (assets) */
.assets-block {
  position: relative;
}

.assets-card {
  background:
    radial-gradient(circle at 10% 20%, rgba(35, 162, 255, 0.45), rgba(12, 19, 31, 0.2)),
    rgba(12, 19, 31, 0.6);
  border: 1px solid rgba(83, 206, 255, 0.45);
  border-radius: 1.4rem;
  padding: 1.25rem 1rem 1.2rem;
  backdrop-filter: blur(6px);
  overflow: hidden;
  min-height: 300px;
  box-shadow: 0 14px 45px rgba(0, 0, 0, 0.25);
}

.assets-header {
  display: flex;
  justify-content: flex-start;
  margin-bottom: 1.25rem;
}

.badge-big {
  background: radial-gradient(circle at 30% 30%, #3fc2ff 0%, #1b63b1 70%);
  width: 118px;
  height: 118px;
  border-radius: 9999px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  text-align: center;
  gap: 0.25rem;
  color: #fff;
  font-weight: 600;
  box-shadow: 0 10px 30px rgba(23, 152, 255, 0.35);
}

.badge-big .big {
  font-size: 1.7rem;
  line-height: 1;
}

.badge-big .small {
  font-size: 0.85rem;
}

.assets-table {
  background: rgba(1, 5, 12, 0.25);
  border: 1px solid rgba(255, 255, 255, 0.02);
  border-radius: 1rem;
  overflow: hidden;
}

.table-head,
.table-row {
  display: grid;
  grid-template-columns: 0.9fr 0.6fr 0.6fr;
  gap: 0.75rem;
  padding: 0.65rem 0.9rem;
}

.table-head {
  background: rgba(1, 6, 13, 0.38);
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: rgba(216, 227, 244, 0.8);
}

.table-row {
  border-bottom: 1px solid rgba(255, 255, 255, 0.025);
  font-size: 0.75rem;
  align-items: center;
  color: rgba(236, 243, 255, 0.75);
}

.table-row:last-child {
  border-bottom: none;
}

.pair {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.flag-circle {
  width: 18px;
  height: 18px;
  border-radius: 9999px;
  background: radial-gradient(circle, #ffffff 0%, #7bbaff 40%, #2453f5 100%);
  opacity: 0.85;
}

.change.up {
  color: #4adc84;
  font-weight: 500;
}

.rate {
  color: rgba(255, 255, 255, 0.7);
}

/* right bottom (big text) */
.bottom-copy {
  background: rgba(7, 8, 12, 0.25);
}

.bottom-title {
  font-size: 1.9rem;
  font-weight: 700;
  color: #ffffff;
  margin-bottom: 1.25rem;
  line-height: 1.1;
}

.bottom-body {
  white-space: pre-line;
  color: rgba(226, 232, 255, 0.7);
  line-height: 1.6;
  margin-bottom: 1.75rem;
}

.cta {
  background: #31a85f;
  border: none;
  padding: 0.75rem 1.4rem;
  font-weight: 600;
  border-radius: 9999px;
}

/* responsive */
@media (max-width: 1024px) {
  .top-row {
    grid-template-columns: 1fr;
  }
  .year-card {
    justify-content: flex-start;
  }
  .bottom-row {
    grid-template-columns: 1fr;
  }
  .assets-card {
    max-width: 470px;
  }
}

@media (max-width: 640px) {
  .about-page {
    padding: 2.5rem 1rem 3rem;
  }
  .intro-copy .eyebrow {
    font-size: 2.25rem;
  }
  .bottom-title {
    font-size: 1.55rem;
  }
  .assets-card {
    border-radius: 1.1rem;
  }
}
</style>
