<template>
  <main v-if="!activeGame" class="page">
    <section class="card panel">
      <p class="muted">休闲游戏</p>
      <h1>选一个游戏开始玩</h1>
      <p class="muted">这次可以玩 5 分钟。开始后计时，时间到会自动退出。中途离开也会继续计时。</p>
      <p v-if="store.playSession" class="banner ok">剩余时间 {{ formatClock(remaining) }}</p>
    </section>

    <p v-if="message" class="banner error">{{ message }}</p>

    <section class="game-grid">
      <button
        v-for="game in casualGames"
        :key="game.id"
        class="card game-card"
        @click="openGame(game.id)"
      >
        <span class="icon">{{ game.icon }}</span>
        <strong>{{ game.name }}</strong>
        <span class="muted">{{ game.description }}</span>
      </button>
    </section>

    <router-link class="btn ghost" to="/child/rewards">返回奖惩中心</router-link>
  </main>

  <div v-else class="play-shell">
    <header class="play-bar">
      <button class="btn ghost" @click="leaveGame">换游戏</button>
      <div class="timer" :class="{ warn: remaining <= 30 }">
        <span>剩余</span>
        <strong>{{ formatClock(remaining) }}</strong>
      </div>
      <button class="btn coral" @click="leaveToRewards">退出</button>
    </header>
    <iframe
      class="game-frame"
      :title="activeGame.name"
      :src="gameSrc"
      :sandbox="external ? 'allow-scripts allow-same-origin' : undefined"
      :referrerpolicy="external ? 'strict-origin-when-cross-origin' : undefined"
      allow="autoplay"
    />
    <div v-if="timeUp" class="timeup">
      <section class="card panel">
        <h2>时间到啦</h2>
        <p>5 分钟休闲游戏结束了。想再玩，需要重新用积分兑换。</p>
        <button class="btn" @click="leaveToRewards">回到奖惩中心</button>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { casualGameById, casualGameUrl, casualGames, isExternalGame } from '../data/casualGames'
import { useChildStore } from '../stores/childStore'
import { endPlaySession, remainingPlaySeconds, startPlaySession } from '../../shared/services/playSessionService'
import { formatClock } from '../../shared/utils/datetime'
import { playTimeUpChime } from '../../shared/utils/sound'

const store = useChildStore()
const route = useRoute()
const router = useRouter()
const message = ref('')
const timeUp = ref(false)
const remaining = ref(0)
let ticker: number | undefined
let ending = false

const gameId = computed(() => (typeof route.params.gameId === 'string' ? route.params.gameId : ''))
const activeGame = computed(() => (gameId.value ? casualGameById(gameId.value) : undefined))
// Sandboxing keeps an external game from leaving the timed play page.
const external = computed(() => Boolean(activeGame.value && isExternalGame(activeGame.value)))
const gameSrc = computed(() => (activeGame.value ? casualGameUrl(activeGame.value) : ''))

function refreshRemaining() {
  remaining.value = store.playSession ? remainingPlaySeconds(store.playSession, store.nowTick) : 0
}

async function ensureSession() {
  if (!store.ready) await store.init()
  await store.refreshLocal()
  refreshRemaining()
  if (!store.playSession) {
    if (ending || timeUp.value) return false
    message.value = '请先用 10 积分兑换 5 分钟休闲游戏。'
    await router.replace('/child/rewards')
    return false
  }
  return true
}

async function finishPlay() {
  if (ending) return
  ending = true
  timeUp.value = true
  await playTimeUpChime()
  await endPlaySession()
  await store.refreshLocal()
  window.setTimeout(() => {
    void router.push({ path: '/child/rewards', query: { play: 'ended' } })
  }, 1600)
}

async function openGame(id: string) {
  message.value = ''
  try {
    if (!(await ensureSession())) return
    await startPlaySession(id)
    await store.refreshLocal()
    await router.push(`/child/play/${id}`)
  } catch (err) {
    message.value = err instanceof Error ? err.message : '暂时不能开始游戏'
  }
}

async function leaveGame() {
  await store.refreshLocal()
  await router.push('/child/play')
}

async function leaveToRewards() {
  await store.refreshLocal()
  await router.push('/child/rewards')
}

async function tickPlay() {
  store.tick()
  const hadOpenPass = Boolean(store.playSession) || remaining.value > 0
  await store.refreshLocal()
  refreshRemaining()
  if (!ending && hadOpenPass && remaining.value <= 0) {
    await finishPlay()
  }
}

watch(
  () => [route.params.gameId, store.ready] as const,
  async () => {
    if (!(await ensureSession())) return
    if (!gameId.value) return
    if (!activeGame.value) {
      await router.replace('/child/play')
      return
    }
    try {
      await startPlaySession(gameId.value)
      await store.refreshLocal()
      refreshRemaining()
      if (remaining.value <= 0) await finishPlay()
    } catch (err) {
      if (ending || timeUp.value) return
      message.value = err instanceof Error ? err.message : '暂时不能开始游戏'
      await router.replace('/child/rewards')
    }
  },
)

onMounted(async () => {
  await ensureSession()
  ticker = window.setInterval(() => {
    void tickPlay()
  }, 1000)
})

onUnmounted(() => {
  if (ticker) window.clearInterval(ticker)
})
</script>

<style scoped>
.panel { padding: 22px; margin-bottom: 16px; display: grid; gap: 10px; }
.panel h1, .panel h2 { margin: 0; }
.game-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 14px;
  margin-bottom: 18px;
}
.game-card {
  display: grid;
  gap: 8px;
  padding: 20px;
  text-align: left;
  min-height: 160px;
  background: #eef8ff;
}
.game-card .icon { font-size: 36px; }
.game-card strong { font-size: 26px; }
.play-shell {
  min-height: 100vh;
  display: grid;
  grid-template-rows: auto 1fr;
  background: #1b2433;
}
.play-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: calc(10px + var(--safe-top)) 12px 10px;
  background: #fffdf8;
  border-bottom: 3px solid var(--line);
}
.timer {
  display: grid;
  justify-items: center;
  min-width: 120px;
}
.timer span { color: var(--ink-soft); font-size: 13px; font-weight: 700; }
.timer strong { font-size: 28px; }
.timer.warn strong { color: var(--coral); }
.game-frame {
  width: 100%;
  height: 100%;
  border: 0;
  background: #070b16;
}
.timeup {
  position: fixed;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(58, 42, 34, 0.45);
}
.timeup .panel { width: min(420px, 100%); margin: 0; }
@media (max-width: 720px) {
  .game-grid { grid-template-columns: 1fr; }
  .play-bar .btn { padding: 0 12px; }
}
</style>
