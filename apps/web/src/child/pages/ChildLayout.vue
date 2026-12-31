<template>
  <div class="child-shell">
    <router-view />
    <nav v-if="!playing" class="tabbar">
      <router-link
        v-for="tab in tabs"
        :key="tab.to"
        :to="tab.to"
        :class="{ active: activeTab === tab.to }"
        :aria-current="activeTab === tab.to ? 'page' : undefined"
      >
        {{ tab.label }}
      </router-link>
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
const tabs = [
  { to: '/child', label: '今日' },
  { to: '/child/progress', label: '进度' },
  { to: '/child/scores', label: '成绩' },
  { to: '/child/rewards', label: '奖惩' },
  { to: '/child/settings', label: '我的' },
]
// Task detail pages belong to the 今日 tab.
const activeTab = computed(() => {
  const path = route.path.replace(/\/+$/, '')
  return tabs.find((tab) => tab.to === path)?.to || '/child'
})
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
.tabbar a.active {
  background: #ffb703;
  color: #3a2a22;
}
</style>
