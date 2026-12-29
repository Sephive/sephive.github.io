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

    <p v-if="message" class="banner" :class="error ? 'error' : 'ok'">{{ message }}</p>

    <section class="stack">
      <article v-for="reward in enabledRewards" :key="reward.id" class="card reward">
        <div>
          <h2>{{ reward.name }}</h2>
          <p class="muted">{{ reward.description }}</p>
        </div>
        <div class="row space">
          <strong>{{ reward.points }} 积分</strong>
          <button class="btn" :disabled="store.points.balance < reward.points || redeeming" @click="redeem(reward.id)">
            {{ store.points.balance < reward.points ? '积分不足' : '兑换' }}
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
import { computed, ref } from 'vue'
import { useChildStore } from '../stores/childStore'

const store = useChildStore()
const redeeming = ref(false)
const message = ref('')
const error = ref(false)
const enabledRewards = computed(() =>
  store.rewards.items.filter((item) => item.enabled).slice().sort((a, b) => a.sort_order - b.sort_order),
)

async function redeem(id: string) {
  const reward = enabledRewards.value.find((item) => item.id === id)
  if (!reward) return
  redeeming.value = true
  error.value = false
  try {
    await store.redeem(reward)
    message.value = `兑换成功：${reward.name}`
  } catch (err) {
    error.value = true
    message.value = err instanceof Error ? err.message : '兑换失败'
  } finally {
    redeeming.value = false
  }
}
</script>

<style scoped>
.panel, .reward { padding: 20px; margin-bottom: 16px; }
.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.grid div { background: var(--paper); border-radius: 16px; padding: 12px; }
.grid span { display: block; color: var(--ink-soft); }
.reward h2 { margin: 0 0 8px; }
@media (max-width: 720px) {
  .grid { grid-template-columns: 1fr; }
}
</style>
