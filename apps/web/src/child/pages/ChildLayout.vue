<template>
  <div class="child-shell">
    <router-view />
    <nav class="tabbar">
      <router-link to="/child">今日</router-link>
      <router-link to="/child/progress">进度</router-link>
      <router-link to="/child/rewards">奖励</router-link>
      <router-link to="/child/settings">我的</router-link>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { useChildStore } from '../stores/childStore'

const store = useChildStore()
let timer: number | undefined
let poller: number | undefined

async function onVisible() {
  if (document.visibilityState === 'visible') {
    store.tick()
    await store.loadAssignment(store.date, true)
  }
}

onMounted(async () => {
  if (!store.ready) await store.init()
  timer = window.setInterval(() => store.tick(), 1000)
  poller = window.setInterval(() => store.loadAssignment(store.date, true), 5 * 60 * 1000)
  document.addEventListener('visibilitychange', onVisible)
  window.addEventListener('focus', onVisible)
})

onUnmounted(() => {
  if (timer) window.clearInterval(timer)
  if (poller) window.clearInterval(poller)
  document.removeEventListener('visibilitychange', onVisible)
  window.removeEventListener('focus', onVisible)
})
</script>

<style scoped>
.child-shell { min-height: 100vh; }
.tabbar {
  position: fixed;
  left: 50%;
  bottom: calc(12px + var(--safe-bottom));
  transform: translateX(-50%);
  width: min(560px, calc(100% - 24px));
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  background: rgba(255, 250, 241, 0.94);
  border: 1px solid var(--line);
  border-radius: 999px;
  padding: 6px;
  box-shadow: var(--shadow);
  backdrop-filter: blur(12px);
}
.tabbar a {
  min-height: 48px;
  display: grid;
  place-items: center;
  border-radius: 999px;
  font-weight: 700;
}
.tabbar a.router-link-active {
  background: var(--forest);
  color: #f7f1e6;
}
</style>
