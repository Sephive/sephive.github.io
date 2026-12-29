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

async function refreshFromNetwork() {
  store.tick()
  await store.loadAssignment(store.date, true)
}

async function onVisible() {
  if (document.visibilityState === 'visible') {
    await refreshFromNetwork()
  }
}

async function onPageShow(event: PageTransitionEvent) {
  if (event.persisted) await refreshFromNetwork()
}

onMounted(async () => {
  if (!store.ready) await store.init()
  timer = window.setInterval(() => store.tick(), 1000)
  poller = window.setInterval(() => store.loadAssignment(store.date, true), 60 * 1000)
  document.addEventListener('visibilitychange', onVisible)
  window.addEventListener('focus', onVisible)
  window.addEventListener('pageshow', onPageShow)
})

onUnmounted(() => {
  if (timer) window.clearInterval(timer)
  if (poller) window.clearInterval(poller)
  document.removeEventListener('visibilitychange', onVisible)
  window.removeEventListener('focus', onVisible)
  window.removeEventListener('pageshow', onPageShow)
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
  background: #fffdf8;
  border: 3px solid var(--line);
  border-radius: 999px;
  padding: 6px;
  box-shadow: 0 8px 0 rgba(58, 42, 34, 0.12);
}
.tabbar a {
  min-height: 48px;
  display: grid;
  place-items: center;
  border-radius: 999px;
  font-weight: 800;
}
.tabbar a.router-link-active {
  background: #ffb703;
  color: #3a2a22;
}
</style>
