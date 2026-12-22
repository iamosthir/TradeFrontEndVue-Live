<template>
  <!-- Skeleton for the trade screen: the same shapes as the loaded layout -->
  <div class="lts" aria-hidden="true">
    <!-- App layout -->
    <div class="lts-app">
      <div class="lts-row">
        <span class="ds-skel ds-round" style="width: 36px; height: 36px"></span>
        <span class="lts-stack">
          <span class="ds-skel" style="width: 110px; height: 16px"></span>
          <span class="ds-skel" style="width: 80px; height: 10px"></span>
        </span>
        <span class="lts-spacer"></span>
        <span class="ds-skel ds-pill" style="width: 64px; height: 24px"></span>
      </div>
      <span
        class="ds-skel"
        style="width: 170px; height: 34px; margin-top: 18px; border-radius: 12px"
      ></span>
      <div class="lts-row" style="margin-top: 10px">
        <span v-for="n in 3" :key="n" class="ds-skel" style="width: 70px; height: 10px"></span>
      </div>
      <span class="ds-skel lts-chart"></span>
      <div class="lts-row" style="margin-top: 18px">
        <span v-for="n in 3" :key="n" class="ds-skel lts-tile"></span>
      </div>
    </div>

    <!-- Website layout -->
    <div class="lts-web">
      <div class="ds-skel lts-panel"></div>
      <div class="lts-col">
        <div class="ds-skel" style="height: 64px; border-radius: 22px"></div>
        <div class="ds-skel" style="height: 560px; border-radius: 22px"></div>
        <div class="ds-skel" style="height: 220px; border-radius: 22px"></div>
      </div>
      <div class="lts-col">
        <div class="ds-skel" style="height: 620px; border-radius: 22px"></div>
      </div>
    </div>
  </div>
</template>

<script setup>
// Skeleton loader for the trade dashboard
</script>

<style scoped>
.lts-app {
  padding: 8px var(--gutter) 24px;
  display: flex;
  flex-direction: column;
}
.lts-row {
  display: flex;
  align-items: center;
  gap: 12px;
}
.lts-stack {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.lts-spacer {
  flex: 1;
}
.lts-chart {
  height: 320px;
  margin-top: 20px;
  border-radius: 22px;
}
.lts-tile {
  flex: 1;
  height: 64px;
  border-radius: 14px;
}
.lts-web {
  display: none;
}
@media (min-width: 1024px) {
  .lts-app {
    display: none;
  }
  .lts-web {
    display: grid;
    grid-template-columns: 320px minmax(0, 1fr) 344px;
    gap: 14px;
    padding: 14px 18px 18px;
  }
  .lts-panel {
    height: 720px;
    border-radius: 22px;
  }
  .lts-col {
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }
}
@media (min-width: 1024px) and (max-width: 1279px) {
  .lts-web {
    grid-template-columns: minmax(0, 1fr) 330px;
  }
  .lts-panel {
    display: none;
  }
}
</style>
