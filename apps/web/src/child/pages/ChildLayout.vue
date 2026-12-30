<template>
  <div class="child-shell">
    <router-view />
    <nav v-if="!playing" class="tabbar">
      <router-link to="/child">今日</router-link>
      <router-link to="/child/progress">进度</router-link>
      <router-link to="/child/scores">成绩</router-link>
      <router-link to="/child/rewards">奖励</router-link>
      <router-link to="/child/settings">我的</router-link>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useChildStore } from '../stores/childStore'
import { playTimeUpChime } from '../../shared/utils/sound'
import { releaseStudyWakeLock, requestStudyWakeLock } from '../../shared/services/wakeLockService'

const store = useChildStore()
const route = useRoute()
const playing = computed(() => route.path.startsWith('/child/play'))
let timer: number | undefined
let poller: number | undefined
const announced = new Set<string>()

async function refreshFromNetwork() {
  store.tick()
  await store.loadAssignment(store.date, true)
}

async function syncWakeLock() {
  if (store.activeSession?.status === 'running') {
    await requestStudyWakeLock()
    return
  }
  await releaseStudyWakeLock()
}

function maybeAnnounceTimeUp() {
  const session = store.activeSession
  if (!session || session.status !== 'running') return
  const task = store.tasks.find((item) => item.id === session.task_id)
  if (!task) return
  const targetSeconds = (session.focus_mode ? store.rules.focus_minutes : task.estimated_minutes) * 60
  if (store.liveSeconds < targetSeconds) return
  const key = `${session.id}:${targetSeconds}`
  if (announced.has(key)) return
  announced.add(key)
  void playTimeUpChime()
}

async function onVisible() {
  if (document.visibilityState === 'visible') {
    await refreshFromNetwork()
    await syncWakeLock()
  }
}

async function onPageShow(event: PageTransitionEvent) {
  if (event.persisted) await refreshFromNetwork()
  await syncWakeLock()
}

watch(
  () => [store.activeSession?.id, store.activeSession?.status] as const,
  async () => {
    await syncWakeLock()
    maybeAnnounceTimeUp()
  },
)

onMounted(async () => {
  if (!store.ready) await store.init()
  timer = window.setInterval(() => {
    store.tick()
    maybeAnnounceTimeUp()
  }, 1000)
  poller = window.setInterval(() => store.loadAssignment(store.date, true), 60 * 1000)
  document.addEventListener('visibilitychange', onVisible)
  window.addEventListener('focus', onVisible)
  window.addEventListener('pageshow', onPageShow)
  await syncWakeLock()
})

onUnmounted(() => {
  if (timer) window.clearInterval(timer)
  if (poller) window.clearInterval(poller)
  document.removeEventListener('visibilitychange', onVisible)
  window.removeEventListener('focus', onVisible)
  window.removeEventListener('pageshow', onPageShow)
  void releaseStudyWakeLock()
})
</script>

<style scoped>
.child-shell { min-height: 100vh; }
.tabbar {
  position: fixed;
  left: 50%;
  bottom: calc(12px + var(--safe-bottom));
  transform: translateX(-50%);
  width: min(640px, calc(100% - 24px));
  display: grid;
  grid-template-columns: repeat(5, 1fr);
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
  font-size: 15px;
}
.tabbar a.router-link-active {
  background: #ffb703;
  color: #3a2a22;
}
</style>
