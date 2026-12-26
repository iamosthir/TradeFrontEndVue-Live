<script setup>
/**
 * One account figure as an icon card (Live Trade: website strip, phone tile
 * row, phone stats sheet). Each card is its own <dl> (label / value).
 *
 *   <AccountStatCard label="Equity" value="$14,625.01" icon="ph-chart-line-up" hue="emerald" lead />
 *
 * Dark themes: a frosted-glass card whose colour glows through on hover.
 * Light theme: the opposite, a solid opaque card that takes a solid tint and a
 * crisp offset shadow on hover, like a printed tile lifting off the page.
 */
defineProps({
  label: { type: String, required: true },
  value: { type: String, required: true },
  icon: { type: String, required: true }, // a Phosphor name, e.g. 'ph-wallet'
  hue: { type: String, default: 'blue' }, // see the .asc-<hue> classes below
  tone: { type: String, default: '' }, // 'ds-up' | 'ds-down' | ''
  lead: { type: Boolean, default: false },
})
</script>

<template>
  <div class="asc" :class="[`asc-${hue}`, { 'is-lead': lead }]">
    <dl class="asc-in">
      <span class="asc-icon" aria-hidden="true"><i :class="['ph-fill', icon]"></i></span>
      <dt class="asc-k">{{ label }}</dt>
      <dd class="asc-v" :title="value">
        <span class="ds-ltr" :class="tone">{{ value }}</span>
      </dd>
    </dl>
  </div>
</template>

<style scoped>
/* ---- Colour per figure: --c1 / --c2 make the icon tile's gradient ---- */
.asc-emerald {
  --c1: #34d399;
  --c2: #059669;
}
.asc-blue {
  --c1: #60a5fa;
  --c2: #2563eb;
}
.asc-amber {
  --c1: #fbbf24;
  --c2: #ea580c;
}
.asc-cyan {
  --c1: #22d3ee;
  --c2: #0891b2;
}
.asc-indigo {
  --c1: #818cf8;
  --c2: #4f46e5;
}
.asc-teal {
  --c1: #2dd4bf;
  --c2: #0f766e;
}
.asc-rose {
  --c1: #fb7185;
  --c2: #e11d48;
}
.asc-violet {
  --c1: #a78bfa;
  --c2: #7c3aed;
}

/* ---- Card ---- */
.asc {
  --ease: cubic-bezier(0.16, 1, 0.3, 1);
  position: relative;
  isolation: isolate;
  min-width: 0;
  container-type: inline-size;
  border-radius: var(--r-tile);
  transition:
    transform 320ms var(--ease),
    box-shadow 320ms var(--ease),
    border-color 320ms var(--ease),
    background-color 320ms var(--ease);
}
.asc-in {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  grid-template-areas:
    'icon k'
    'v v';
  align-items: center;
  column-gap: 8px;
  row-gap: 8px;
  margin: 0;
  padding: 12px 12px 11px;
}
/* Wide enough: icon on the side, label over value. The lead card is wider by
   design, so it switches later and a row of cards keeps one arrangement. */
@container (min-width: 168px) {
  .asc:not(.is-lead) .asc-in {
    grid-template-areas:
      'icon k'
      'icon v';
    column-gap: 12px;
    row-gap: 2px;
    padding: 13px 14px;
  }
  .asc:not(.is-lead) .asc-icon {
    width: 40px;
    height: 40px;
    font-size: 21px;
    border-radius: 12px;
  }
}
@container (min-width: 220px) {
  .asc.is-lead .asc-in {
    grid-template-areas:
      'icon k'
      'icon v';
    column-gap: 12px;
    row-gap: 2px;
    padding: 13px 14px;
  }
  .asc.is-lead .asc-icon {
    width: 40px;
    height: 40px;
    font-size: 21px;
    border-radius: 12px;
  }
}
.asc-icon {
  grid-area: icon;
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 10px;
  font-size: 17px;
  color: #fff;
  background: linear-gradient(140deg, var(--c1), var(--c2));
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.35),
    0 6px 14px -6px var(--c2);
  transition:
    transform 420ms var(--ease),
    box-shadow 320ms var(--ease);
}
.asc-k {
  grid-area: k;
  min-width: 0;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.25;
  color: var(--text-3);
  text-wrap: balance;
}
.asc-v {
  grid-area: v;
  min-width: 0;
  margin: 0;
  font-size: 16.5px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.015em;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.asc.is-lead .asc-v {
  font-size: 22px;
  letter-spacing: -0.025em;
}

/* ======================== Dark: glass ======================== */
html.dark .asc {
  background:
    linear-gradient(150deg, rgb(255 255 255 / 0.075), rgb(255 255 255 / 0.015) 60%),
    rgb(255 255 255 / 0.02);
  border: 1px solid rgb(255 255 255 / 0.09);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.08),
    0 10px 30px -18px rgb(0 0 0 / 0.6);
  -webkit-backdrop-filter: blur(16px) saturate(150%);
  backdrop-filter: blur(16px) saturate(150%);
}
/* the figure's colour, glowing through the glass from behind the icon */
html.dark .asc::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  background: radial-gradient(
    120% 140% at 0% 0%,
    color-mix(in srgb, var(--c2) 26%, transparent),
    transparent 58%
  );
  opacity: 0.55;
  transition: opacity 360ms var(--ease);
  pointer-events: none;
}
html.dark[dir='rtl'] .asc::before {
  background: radial-gradient(
    120% 140% at 100% 0%,
    color-mix(in srgb, var(--c2) 26%, transparent),
    transparent 58%
  );
}
/* a light sweep across the glass on hover */
html.dark .asc::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(105deg, transparent 35%, rgb(255 255 255 / 0.1) 50%, transparent 65%);
  background-size: 250% 100%;
  background-position: 120% 0;
  opacity: 0;
  pointer-events: none;
}
@media (hover: hover) {
  html.dark .asc:hover {
    transform: translateY(-3px);
    border-color: color-mix(in srgb, var(--c1) 45%, transparent);
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.14),
      0 18px 38px -18px color-mix(in srgb, var(--c2) 70%, transparent);
  }
  html.dark .asc:hover::before {
    opacity: 1;
  }
  html.dark .asc:hover::after {
    opacity: 1;
    background-position: -20% 0;
    transition:
      background-position 900ms var(--ease),
      opacity 200ms ease;
  }
  html.dark .asc:hover .asc-icon {
    transform: scale(1.08) rotate(-8deg);
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.4),
      0 0 0 4px color-mix(in srgb, var(--c1) 16%, transparent),
      0 10px 22px -6px var(--c2);
  }
}

/* ======================== Light: solid (the opposite of glass) ======================== */
html:not(.dark) .asc {
  background: var(--bg-raised);
  border: 1px solid rgb(16 20 28 / 0.08);
  box-shadow: 0 1px 2px rgb(20 26 40 / 0.05);
}
/* a solid colour bar that grows along the bottom on hover */
html:not(.dark) .asc::after {
  content: '';
  position: absolute;
  inset-inline: 12px;
  bottom: -1px;
  height: 3px;
  border-radius: 3px 3px 0 0;
  background: linear-gradient(90deg, var(--c1), var(--c2));
  transform: scaleX(0);
  transform-origin: var(--asc-origin, left);
  transition: transform 380ms var(--ease);
  pointer-events: none;
}
html[dir='rtl'] .asc {
  --asc-origin: right;
}
@media (hover: hover) {
  html:not(.dark) .asc:hover {
    transform: translate(-2px, -2px);
    background: color-mix(in srgb, var(--c1) 9%, var(--bg-raised));
    border-color: color-mix(in srgb, var(--c2) 38%, transparent);
    /* crisp, unblurred offset: a solid object, not frosted glass */
    box-shadow: 4px 4px 0 color-mix(in srgb, var(--c2) 26%, transparent);
  }
  html[dir='rtl']:not(.dark) .asc:hover {
    transform: translate(2px, -2px);
    box-shadow: -4px 4px 0 color-mix(in srgb, var(--c2) 26%, transparent);
  }
  html:not(.dark) .asc:hover::after {
    transform: scaleX(1);
  }
  html:not(.dark) .asc:hover .asc-icon {
    transform: translateY(-1px) scale(1.06);
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.35),
      0 3px 0 var(--c2);
  }
}

/* Touch: a short press instead of hover */
.asc:active {
  transform: scale(0.98);
}

@media (prefers-reduced-motion: reduce) {
  .asc,
  .asc-icon,
  .asc::before,
  .asc::after {
    transition: none !important;
  }
  .asc:hover,
  .asc:hover .asc-icon,
  .asc:active {
    transform: none !important;
  }
}
</style>
