<template>
  <div class="penalty">
    <section class="card panel">
      <div class="row space">
        <div>
          <h2>惩罚扣分</h2>
          <p class="muted intro">选一项，确认后从可用积分里扣除。今天已扣 {{ todayTotal }} 分。</p>
        </div>
        <button class="btn ghost" type="button" @click="openCustom">其他原因</button>
      </div>

      <div v-for="group in penaltyGroups" :key="group.id" class="group">
        <h3>{{ group.name }}</h3>
        <div class="presets">
          <button v-for="item in group.items" :key="item.id" class="preset" type="button" @click="openPreset(item)">
            <span class="icon" aria-hidden="true">{{ item.icon }}</span>
            <span class="name">
              {{ item.name }}
              <small v-if="todayCount(item.id)">今天已扣 {{ todayCount(item.id) }} 次</small>
            </span>
            <strong class="minus">-{{ item.points }}</strong>
          </button>
        </div>
      </div>
    </section>

    <section class="card panel">
      <h2>扣分记录</h2>
      <article v-for="record in store.points.penalties" :key="record.id" class="record" :class="{ revoked: record.revoked }">
        <div class="record-main">
          <strong>{{ record.reason }}</strong>
          <span class="muted">{{ formatDateTime(record.created_at) }}</span>
        </div>
        <strong class="minus">-{{ record.points }}</strong>
        <span v-if="record.revoked" class="muted">已撤销</span>
        <div v-else-if="revokingId === record.id" class="row">
          <button class="btn small" type="button" :disabled="busy" @click="confirmRevoke(record)">确认撤销</button>
          <button class="btn ghost small" type="button" @click="revokingId = ''">取消</button>
        </div>
        <button v-else class="btn ghost small" type="button" @click="revokingId = record.id">撤销</button>
      </article>
      <p v-if="!store.points.penalties.length" class="muted">还没有扣分记录，继续保持。</p>
    </section>

    <Teleport to="body">
      <p v-if="message" class="banner toast" :class="failed ? 'error' : 'ok'" role="status">{{ message }}</p>
      <div v-if="draft" class="overlay" @click.self="close" @keydown.esc="close">
        <form ref="dialog" class="card dialog" role="dialog" aria-modal="true" aria-labelledby="penalty-title" tabindex="-1" novalidate @submit.prevent="confirm">
          <h2 id="penalty-title">{{ isCustom ? '其他原因扣分' : draft.reason }}</h2>
          <p v-if="!isCustom && todayCount(draft.presetId)" class="banner">这一项今天已经扣过 {{ todayCount(draft.presetId) }} 次，确认要再扣一次吗？</p>

          <label v-if="isCustom" class="field">
            扣分原因
            <input v-model="draft.reason" :maxlength="MAX_PENALTY_REASON" placeholder="例如：没刷牙就睡觉" />
          </label>

          <div class="field">
            <label for="penalty-points">扣除积分</label>
            <div class="options">
              <button
                v-for="value in PENALTY_POINT_OPTIONS"
                :key="value"
                class="option"
                :class="{ active: draft.points === value }"
                type="button"
                :aria-pressed="draft.points === value"
                @click="draft.points = value"
              >
                {{ value }}
              </button>
              <input id="penalty-points" v-model.number="draft.points" type="number" inputmode="numeric" min="1" :max="MAX_PENALTY_POINTS" step="1" />
            </div>
          </div>

          <p v-if="validPoints" class="preview">
            可用积分 {{ store.points.balance }} → <strong>{{ nextBalance }}</strong>
            <span v-if="nextBalance < 0">，之后获得的积分会先补上欠的分。</span>
          </p>
          <p v-if="formError" class="banner error" role="alert">{{ formError }}</p>

          <div class="actions">
            <button class="btn ghost" type="button" @click="close">取消</button>
            <button class="btn coral" type="submit" :disabled="busy">{{ validPoints ? `确认扣 ${draft.points} 分` : '确认扣分' }}</button>
          </div>
        </form>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref } from 'vue'
import { useChildStore } from '../stores/childStore'
import {
  CUSTOM_PENALTY_ID,
  MAX_PENALTY_POINTS,
  MAX_PENALTY_REASON,
  PENALTY_POINT_OPTIONS,
  penaltyGroups,
  type PenaltyPreset,
} from '../../shared/data/penalties'
import { formatDateTime, localDateOf, todayDate } from '../../shared/utils/datetime'
import type { PenaltyRecord } from '../../shared/utils/points'

interface Draft {
  presetId: string
  reason: string
  points: number | ''
}

const store = useChildStore()
const draft = ref<Draft | null>(null)
const dialog = ref<HTMLFormElement | null>(null)
const busy = ref(false)
const formError = ref('')
const message = ref('')
const failed = ref(false)
const revokingId = ref('')
let toastTimer: number | undefined

function notify(text: string, isError = false) {
  message.value = text
  failed.value = isError
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => (message.value = ''), 3000)
}

onUnmounted(() => window.clearTimeout(toastTimer))

const isCustom = computed(() => draft.value?.presetId === CUSTOM_PENALTY_ID)
const validPoints = computed(() => {
  const value = draft.value?.points
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= MAX_PENALTY_POINTS
})
const nextBalance = computed(() => store.points.balance - Number(draft.value?.points || 0))
const todayRecords = computed(() => {
  const today = todayDate(new Date(store.nowTick))
  return store.points.penalties.filter((item) => !item.revoked && localDateOf(item.created_at) === today)
})
const todayTotal = computed(() => todayRecords.value.reduce((sum, item) => sum + item.points, 0))

function todayCount(presetId: string) {
  return todayRecords.value.filter((item) => item.presetId === presetId).length
}

async function open(next: Draft) {
  draft.value = next
  formError.value = ''
  message.value = ''
  await nextTick()
  dialog.value?.focus()
}

function openPreset(item: PenaltyPreset) {
  void open({ presetId: item.id, reason: item.name, points: item.points })
}

function openCustom() {
  void open({ presetId: CUSTOM_PENALTY_ID, reason: '', points: 5 })
}

function close() {
  if (!busy.value) draft.value = null
}

async function confirm() {
  if (!draft.value || busy.value) return
  const { presetId, reason } = draft.value
  const points = Number(draft.value.points)
  busy.value = true
  formError.value = ''
  try {
    await store.penalize({ presetId, reason, points })
    draft.value = null
    notify(`已扣 ${points} 分：${reason.trim()}`)
  } catch (err) {
    formError.value = err instanceof Error ? err.message : '扣分失败'
  } finally {
    busy.value = false
  }
}

async function confirmRevoke(record: PenaltyRecord) {
  busy.value = true
  try {
    await store.cancelPenalty(record.id)
    notify(`已撤销，退回 ${record.points} 分：${record.reason}`)
  } catch (err) {
    notify(err instanceof Error ? err.message : '撤销失败', true)
  } finally {
    revokingId.value = ''
    busy.value = false
  }
}
</script>

<style scoped>
.panel { padding: 20px; margin-bottom: 16px; display: grid; gap: 14px; }
h2, h3, p { margin: 0; }
.intro { margin-top: 6px; }
.group { display: grid; gap: 8px; }
h3 { font-size: 20px; color: var(--ink-soft); }
.presets { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 10px; }
.preset {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  min-height: 60px;
  padding: 10px 14px;
  border: 2px solid var(--line);
  border-radius: 18px;
  background: #fff1ec;
  text-align: left;
  font-weight: 700;
}
.preset:active { transform: translateY(1px); }
.icon { font-size: 24px; }
.name small { display: block; margin-top: 2px; color: var(--ink-soft); font-size: 12px; }
.minus { color: #c23a2b; font-size: 18px; }
.record {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 16px;
  background: var(--paper);
}
.record-main { flex: 1 1 160px; display: grid; gap: 2px; overflow-wrap: anywhere; }
.record-main .muted { font-size: 14px; }
.revoked strong { text-decoration: line-through; color: var(--ink-soft); }
.small { min-height: 40px; padding: 0 14px; font-size: 14px; box-shadow: none; }
.toast {
  position: fixed;
  top: calc(16px + var(--safe-top));
  left: 50%;
  z-index: 40;
  width: max-content;
  max-width: calc(100% - 32px);
  transform: translateX(-50%);
  border: 2px solid var(--line);
  font-weight: 700;
  pointer-events: none;
}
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
@media (max-width: 720px) {
  .panel { padding: 16px; }
}
</style>
