<template>
  <main class="page rewards-page" :class="{ fit: tab === 'reward' }">
    <section class="card summary">
      <h1>积分奖惩中心</h1>
      <div class="stats">
        <div><span>可用积分</span><strong :class="{ negative: store.points.balance < 0 }">{{ store.points.balance }}</strong></div>
        <div><span>累计获得</span><strong>{{ store.points.earned }}</strong></div>
        <div><span>累计消费</span><strong>{{ store.points.spent }}</strong></div>
        <div><span>累计扣分</span><strong class="negative">{{ store.points.penalized }}</strong></div>
      </div>
    </section>

    <p v-if="route.query.play === 'ended' && !message" class="banner ok">5 分钟休闲游戏结束了。想再玩，需要重新兑换。</p>
    <p v-if="message" class="banner" :class="error ? 'error' : 'ok'" role="status">{{ message }}</p>

    <section v-if="store.playSession && !passInCard" class="card play-pass">
      <span><strong>休闲游戏通行证</strong> · 剩余 {{ formatClock(playRemaining) }}</span>
      <router-link class="btn amber" to="/child/play">去玩游戏</router-link>
    </section>

    <div class="switch" role="tablist" aria-label="奖惩">
      <button type="button" role="tab" :aria-selected="tab === 'reward'" :class="{ active: tab === 'reward' }" @click="switchTab('reward')">🎁 奖励兑换</button>
      <button type="button" role="tab" :aria-selected="tab === 'penalty'" class="penalty" :class="{ active: tab === 'penalty' }" @click="switchTab('penalty')">⚠️ 惩罚扣分</button>
    </div>

    <PenaltyPanel v-if="tab === 'penalty'" />

    <section v-else class="rewards">
      <article v-for="reward in enabledRewards" :key="reward.id" class="card reward" :class="{ pass: hasPass(reward) }">
        <span class="icon" aria-hidden="true">{{ rewardIcon(reward) }}</span>
        <div class="reward-main">
          <h2>{{ reward.name }}</h2>
          <p v-if="hasPass(reward)" class="muted">已兑换，剩余 {{ formatClock(playRemaining) }}</p>
          <p v-else class="muted" :title="reward.description">{{ reward.description }}</p>
        </div>
        <div class="reward-foot">
          <strong class="price">{{ reward.points }} <small>积分</small></strong>
          <router-link v-if="hasPass(reward)" class="btn amber" to="/child/play">去玩游戏</router-link>
          <button v-else class="btn" type="button" :disabled="redeemDisabled(reward)" @click="redeem(reward.id)">
            {{ redeemLabel(reward) }}
          </button>
        </div>
      </article>

      <article class="card reward custom">
        <span class="icon" aria-hidden="true">✨</span>
        <div class="reward-main">
          <h2>其他兑换</h2>
          <p class="muted">和家长商量好，自己填写内容和积分。</p>
        </div>
        <div class="reward-foot">
          <strong class="price"><small>自定积分</small></strong>
          <button class="btn secondary" type="button" :disabled="store.points.balance < 1" @click="openCustom">
            {{ store.points.balance < 1 ? '积分不足' : '去填写' }}
          </button>
        </div>
      </article>
    </section>

    <section class="card history">
      <div class="history-head">
        <button type="button" :class="{ active: historyView === 'ledger' }" :aria-pressed="historyView === 'ledger'" @click="historyTab = 'ledger'">积分明细</button>
        <button v-if="tab === 'reward'" type="button" :class="{ active: historyView === 'redeemed' }" :aria-pressed="historyView === 'redeemed'" @click="historyTab = 'redeemed'">
          已兑换奖励（{{ store.redemptions.length }}）
        </button>
      </div>
      <ul v-if="historyView === 'ledger'" class="history-list">
        <li v-for="entry in store.points.ledger" :key="entry.id">
          <span class="what">{{ entry.description }}</span>
          <time class="muted">{{ shortTime(entry.created_at) }}</time>
          <strong :class="signedPoints(entry) < 0 ? 'negative' : 'positive'">{{ signedPoints(entry) < 0 ? '-' : '+' }}{{ Math.abs(entry.points) }}</strong>
        </li>
        <li v-if="!store.points.ledger.length" class="muted">还没有积分记录。</li>
      </ul>
      <ul v-else class="history-list">
        <li v-for="item in store.redemptions" :key="item.id">
          <span class="what">{{ item.reward_name }}</span>
          <time class="muted">{{ shortTime(item.redeemed_at) }}</time>
          <strong class="negative">-{{ item.points_spent }}</strong>
        </li>
        <li v-if="!store.redemptions.length" class="muted">还没有兑换记录。</li>
      </ul>
    </section>

    <Teleport to="body">
      <div v-if="customOpen" class="overlay" @click.self="closeCustom" @keydown.esc="closeCustom">
        <form ref="dialog" class="card dialog" role="dialog" aria-modal="true" aria-labelledby="custom-title" tabindex="-1" novalidate @submit.prevent="confirmCustom">
          <h2 id="custom-title">其他兑换</h2>
          <label class="field">
            兑换内容
            <input v-model="customName" :maxlength="MAX_CUSTOM_REWARD_NAME" placeholder="例如：吃一次冰淇淋" />
          </label>
          <div class="field">
            <label for="custom-points">需要积分</label>
            <div class="options">
              <button
                v-for="value in customOptions"
                :key="value"
                class="option"
                :class="{ active: customPoints === value }"
                type="button"
                :aria-pressed="customPoints === value"
                @click="customPoints = value"
              >
                {{ value }}
              </button>
              <input id="custom-points" v-model.number="customPoints" type="number" inputmode="numeric" min="1" :max="MAX_CUSTOM_REWARD_POINTS" step="1" />
            </div>
          </div>
          <p v-if="customValid" class="preview">
            <template v-if="customShort > 0">可用积分 {{ store.points.balance }}，还差 <strong class="negative">{{ customShort }}</strong> 分</template>
            <template v-else>可用积分 {{ store.points.balance }} → <strong>{{ store.points.balance - Number(customPoints) }}</strong></template>
          </p>
          <p v-if="customError" class="banner error" role="alert">{{ customError }}</p>
          <div class="actions">
            <button class="btn ghost" type="button" @click="closeCustom">取消</button>
            <button class="btn" type="submit" :disabled="redeeming || customShort > 0">确认兑换</button>
          </div>
        </form>
      </div>
    </Teleport>
  </main>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { CASUAL_GAME_REWARD_ID } from '../data/casualGames'
import { useChildStore } from '../stores/childStore'
import { remainingPlaySeconds } from '../../shared/services/playSessionService'
import { MAX_CUSTOM_REWARD_NAME, MAX_CUSTOM_REWARD_POINTS } from '../../shared/services/pointsService'
import { formatClock, formatDateTime } from '../../shared/utils/datetime'
import { signedPoints } from '../../shared/utils/points'
import PenaltyPanel from '../components/PenaltyPanel.vue'
import type { RewardItem } from '../../shared/types/models'

const store = useChildStore()
const route = useRoute()
const router = useRouter()
const redeeming = ref(false)
const message = ref('')
const error = ref(false)
const tab = ref<'reward' | 'penalty'>('reward')
const historyTab = ref<'ledger' | 'redeemed'>('ledger')
const historyView = computed(() => (tab.value === 'reward' ? historyTab.value : 'ledger'))

const customOptions = [10, 20, 50, 100]
const customOpen = ref(false)
const customName = ref('')
const customPoints = ref<number | ''>(20)
const customError = ref('')
const dialog = ref<HTMLFormElement | null>(null)
const customValid = computed(() => {
  const value = customPoints.value
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= MAX_CUSTOM_REWARD_POINTS
})
const customShort = computed(() => (customValid.value ? Math.max(0, Number(customPoints.value) - store.points.balance) : 0))

const icons: Record<string, string> = {
  'reward-weekend-activity': '🎡',
  'reward-family-movie': '🎬',
  [CASUAL_GAME_REWARD_ID]: '🎮',
  family: '🏠',
  play: '🎮',
  study: '📚',
}

function switchTab(next: 'reward' | 'penalty') {
  tab.value = next
  message.value = ''
}
const enabledRewards = computed(() =>
  store.rewards.items.filter((item) => item.enabled).slice().sort((a, b) => a.sort_order - b.sort_order),
)
const playRemaining = computed(() =>
  store.playSession ? remainingPlaySeconds(store.playSession, store.nowTick) : 0,
)
const passInCard = computed(() => tab.value === 'reward' && enabledRewards.value.some(isCasualReward))
let ticker: number | undefined

function isCasualReward(reward: RewardItem) {
  return reward.id === CASUAL_GAME_REWARD_ID
}

function hasPass(reward: RewardItem) {
  return isCasualReward(reward) && Boolean(store.playSession)
}

function rewardIcon(reward: RewardItem) {
  return icons[reward.id] || icons[reward.category] || '🎁'
}

function shortTime(iso: string) {
  const text = formatDateTime(iso)
  return text.startsWith(store.date.slice(0, 4)) ? text.slice(5) : text.slice(0, 10)
}

function redeemDisabled(reward: RewardItem) {
  return redeeming.value || hasPass(reward) || store.points.balance < reward.points
}

function redeemLabel(reward: RewardItem) {
  return store.points.balance < reward.points ? '积分不足' : '兑换'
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

async function openCustom() {
  customName.value = ''
  customPoints.value = Math.min(20, Math.max(1, store.points.balance))
  customError.value = ''
  customOpen.value = true
  await nextTick()
  dialog.value?.focus()
}

function closeCustom() {
  if (!redeeming.value) customOpen.value = false
}

async function confirmCustom() {
  if (redeeming.value) return
  redeeming.value = true
  customError.value = ''
  try {
    const name = customName.value.trim()
    await store.redeemCustom({ name, points: Number(customPoints.value) })
    customOpen.value = false
    error.value = false
    message.value = `兑换成功：${name}`
  } catch (err) {
    customError.value = err instanceof Error ? err.message : '兑换失败'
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
.rewards-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: calc(14px + var(--safe-top));
  padding-bottom: calc(100px + var(--safe-bottom));
}
.rewards-page.fit { min-height: 100dvh; }
.rewards-page > * { flex-shrink: 0; }
.rewards-page > .penalty { margin-bottom: -16px; }
h1, h2, p { margin: 0; }
.banner { padding: 8px 14px; }
.card { border-radius: 22px; box-shadow: 4px 5px 0 rgba(58, 42, 34, 0.14); }

.summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 16px;
}
h1 { font-size: 28px; white-space: nowrap; }
.stats { flex: 1; max-width: 640px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.stats div { background: var(--paper); border-radius: 14px; padding: 6px 8px; text-align: center; }
.stats span { display: block; color: var(--ink-soft); font-size: 13px; }
.stats strong { font-size: 22px; line-height: 1.25; }
.negative { color: #c23a2b; }
.positive { color: var(--forest-deep); }

.play-pass {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 8px 14px;
  background: #eef8ff;
}
.play-pass .btn, .reward .btn {
  min-height: 40px;
  padding: 0 14px;
  border-width: 2px;
  font-size: 15px;
  white-space: nowrap;
  box-shadow: none;
}

.switch { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.switch button {
  min-height: 44px;
  border: 3px solid var(--line);
  border-radius: 999px;
  background: var(--card);
  font-weight: 800;
  font-size: 16px;
}
.switch button.active { background: var(--forest); color: #fffdf8; }
.switch button.penalty.active { background: #d9453a; }

.rewards { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; }
.reward {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px;
}
.reward.custom { border-style: dashed; background: #fff8e6; }
.reward.pass { background: #eef8ff; }
.icon { font-size: 30px; line-height: 1.1; }
.reward-main { flex: 1; min-width: 0; }
.reward h2 { font-size: 19px; line-height: 1.25; margin-bottom: 4px; letter-spacing: 0; text-wrap: balance; }
.reward p {
  font-size: 14px;
  line-height: 1.45;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.reward-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.price { font-size: 22px; color: #b86e00; white-space: nowrap; }
.price small { font-size: 13px; color: var(--ink-soft); }

.history { display: flex; flex-direction: column; gap: 8px; padding: 12px 16px; }
.fit > .history { flex: 1 0 170px; height: 170px; }
.history-head { display: flex; gap: 6px; }
.history-head button {
  min-height: 36px;
  padding: 0 14px;
  border-radius: 999px;
  background: transparent;
  font-weight: 800;
  color: var(--ink-soft);
}
.history-head button.active { background: var(--paper-deep); color: var(--ink); }
.history-list { list-style: none; margin: 0; padding: 0; }
.fit .history-list { flex: 1; min-height: 0; overflow-y: auto; padding-right: 8px; }
.history-list li {
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding: 8px 4px;
  border-bottom: 1px dashed #e2cdb0;
  font-size: 15px;
}
.history-list li:last-child { border-bottom: 0; }
.what { flex: 1; min-width: 0; overflow-wrap: anywhere; }
time { font-size: 13px; white-space: nowrap; }
.history-list strong { min-width: 44px; text-align: right; }

.overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(58, 42, 34, 0.45);
}
.dialog {
  width: min(440px, 100%);
  max-height: calc(100dvh - 32px);
  overflow: auto;
  padding: 22px;
  display: grid;
  gap: 16px;
  outline: none;
}
.options { display: flex; flex-wrap: wrap; gap: 8px; }
.option {
  min-width: 52px;
  min-height: 46px;
  border: 2px solid var(--line);
  border-radius: 14px;
  background: #fff;
  font-weight: 800;
}
.option.active { background: var(--amber); }
.options input { flex: 1 1 80px; width: 80px; min-height: 46px; border-width: 2px; }
.preview { padding: 12px 14px; border-radius: 14px; background: var(--paper); }
.actions { display: grid; grid-template-columns: 1fr 1.4fr; gap: 10px; }
.actions .btn { box-shadow: none; }

@media (max-width: 900px) {
  .summary { flex-direction: column; align-items: stretch; gap: 8px; }
  .stats { max-width: none; }
  .rewards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .reward { display: grid; grid-template-columns: auto minmax(0, 1fr); grid-template-rows: 1fr auto; }
  .reward-foot { grid-column: 1 / -1; }
}

@media (max-width: 600px) {
  .rewards-page { gap: 10px; }
  .summary { padding: 10px; }
  h1 { font-size: 22px; }
  .stats { gap: 4px; }
  .stats div { padding: 4px 2px; }
  .stats span { font-size: 12px; }
  .stats strong { font-size: 18px; }
  .rewards { grid-template-columns: 1fr; gap: 8px; }
  .reward { grid-template-columns: auto minmax(0, 1fr) auto; grid-template-rows: auto; align-items: center; gap: 10px; padding: 8px 12px; border-radius: 18px; }
  .icon { font-size: 24px; }
  .reward h2 { font-size: 17px; margin-bottom: 2px; }
  .reward p { font-size: 12px; }
  .reward-foot { grid-column: auto; flex-direction: column; align-items: flex-end; gap: 4px; }
  .price { font-size: 17px; line-height: 1.1; }
  .reward .btn { min-height: 36px; padding: 0 12px; font-size: 14px; }
  .history { padding: 10px 12px; }
  .fit > .history { flex-basis: 150px; height: 150px; }
  .history-list li { gap: 8px; font-size: 14px; }
  .history-list strong { min-width: 36px; }
}
</style>
