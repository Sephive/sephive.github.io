<template>
  <main class="page">
    <section class="card panel">
      <h1>积分奖励中心</h1>
      <div class="grid">
        <div><span>可用积分</span><strong>{{ store.points.balance }}</strong></div>
        <div><span>累计获得</span><strong>{{ store.points.earned }}</strong></div>
        <div><span>累计消费</span><strong>{{ store.points.spent }}</strong></div>
      </div>
    </section>

    <p v-if="route.query.play === 'ended'" class="banner ok">5 分钟休闲游戏结束了。想再玩，需要重新兑换。</p>
    <p v-if="message" class="banner" :class="error ? 'error' : 'ok'">{{ message }}</p>

    <section v-if="store.playSession" class="card play-pass">
      <div>
        <h2>休闲游戏通行证</h2>
        <p class="muted">已经兑换成功，可以选择破核或小侦探记忆卡。剩余 {{ formatClock(playRemaining) }}。</p>
      </div>
      <router-link class="btn amber" to="/child/play">去玩游戏</router-link>
    </section>

    <section class="stack">
      <article v-for="reward in enabledRewards" :key="reward.id" class="card reward">
        <div>
          <h2>{{ reward.name }}</h2>
          <p class="muted">{{ reward.description }}</p>
        </div>
        <div class="row space">
          <strong>{{ reward.points }} 积分</strong>
          <button
            class="btn"
            :disabled="redeemDisabled(reward)"
            @click="redeem(reward.id)"
          >
            {{ redeemLabel(reward) }}
          </button>
        </div>
      </article>
    </section>

    <section class="card panel">
      <h2>已兑换奖励</h2>
      <p v-for="item in store.redemptions" :key="item.id">{{ item.redeemed_at.slice(0, 10) }} · {{ item.reward_name }} · {{ item.points_spent }} 积分</p>
      <p v-if="!store.redemptions.length" class="muted">还没有兑换记录。</p>
    </section>

    <section class="card panel">
      <h2>积分获取历史</h2>
      <p v-for="entry in store.points.ledger" :key="entry.id">
        {{ entry.created_at.slice(0, 16).replace('T', ' ') }} · {{ entry.description }} ·
        {{ entry.type === 'spend' ? '-' : '+' }}{{ Math.abs(entry.points) }}
      </p>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { CASUAL_GAME_REWARD_ID } from '../data/casualGames'
import { useChildStore } from '../stores/childStore'
import { remainingPlaySeconds } from '../../shared/services/playSessionService'
import { formatClock } from '../../shared/utils/datetime'
import type { RewardItem } from '../../shared/types/models'

const store = useChildStore()
const route = useRoute()
const router = useRouter()
const redeeming = ref(false)
const message = ref('')
const error = ref(false)
const enabledRewards = computed(() =>
  store.rewards.items.filter((item) => item.enabled).slice().sort((a, b) => a.sort_order - b.sort_order),
)
const playRemaining = computed(() =>
  store.playSession ? remainingPlaySeconds(store.playSession, store.nowTick) : 0,
)
let ticker: number | undefined

function isCasualReward(reward: RewardItem) {
  return reward.id === CASUAL_GAME_REWARD_ID
}

function redeemDisabled(reward: RewardItem) {
  if (redeeming.value) return true
  if (isCasualReward(reward) && store.playSession) return true
  return store.points.balance < reward.points
}

function redeemLabel(reward: RewardItem) {
  if (isCasualReward(reward) && store.playSession) return '已兑换，先去玩'
  if (store.points.balance < reward.points) return '积分不足'
  return '兑换'
}

async function redeem(id: string) {
  const reward = enabledRewards.value.find((item) => item.id === id)
  if (!reward) return
  redeeming.value = true
  error.value = false
  try {
    await store.redeem(reward)
    if (isCasualReward(reward)) {
      message.value = '兑换成功，选一个游戏开始 5 分钟休闲时间。'
      await router.push('/child/play')
      return
    }
    message.value = `兑换成功：${reward.name}`
  } catch (err) {
    error.value = true
    message.value = err instanceof Error ? err.message : '兑换失败'
  } finally {
    redeeming.value = false
  }
}

onMounted(() => {
  ticker = window.setInterval(() => {
    store.tick()
    void store.refreshLocal()
  }, 1000)
})

onUnmounted(() => {
  if (ticker) window.clearInterval(ticker)
})
</script>

<style scoped>
.panel, .reward, .play-pass { padding: 20px; margin-bottom: 16px; }
.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.grid div { background: var(--paper); border-radius: 16px; padding: 12px; }
.grid span { display: block; color: var(--ink-soft); }
.reward h2, .play-pass h2 { margin: 0 0 8px; }
.play-pass {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  background: #eef8ff;
}
@media (max-width: 720px) {
  .grid { grid-template-columns: 1fr; }
  .play-pass { flex-direction: column; align-items: stretch; }
}
</style>
