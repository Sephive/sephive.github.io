<template>
  <main v-if="!store.ready" class="page">
    <p class="muted">正在准备今日学习任务…</p>
  </main>
  <main class="page" v-else-if="task">
    <button class="btn ghost" @click="$router.push('/child')">返回今日任务</button>
    <section class="card detail">
      <div class="row space">
        <div class="row tags">
          <span class="chip">{{ store.subjectIcon(task.subject) }} {{ store.subjectName(task.subject) }}</span>
          <span v-if="custom" class="chip temp">临时作业</span>
        </div>
        <span class="chip" :class="`status-${status}`">{{ statusLabel(status) }}</span>
      </div>
      <h1>{{ task.title }}</h1>
      <p class="prewrap">{{ task.description || '按自己的节奏完成这项学习。' }}</p>
      <div class="meta">
        <div><span>预计时长</span><strong>{{ task.estimated_minutes }} 分钟</strong></div>
        <div><span>积分奖励</span><strong>{{ points }}</strong></div>
        <div><span>已学时间</span><strong>{{ formatDuration(learnedSeconds) }}</strong></div>
      </div>

      <div class="timer">
        <TomatoClock
          :seconds="displaySeconds"
          :running="session?.status === 'running'"
          :paused="session?.status === 'paused'"
          :focus-mode="Boolean(session?.focus_mode || focusMode)"
          :focus-minutes="store.rules.focus_minutes"
        />
        <label class="row focus-toggle">
          <input type="checkbox" :checked="focusMode" :disabled="Boolean(session) || status === 'completed'" @change="toggleFocus" />
          使用 25 分钟专注模式（可选）
        </label>
        <div class="actions">
          <button v-if="status !== 'completed' && !session" class="btn" @click="start">开始学习</button>
          <button v-if="session?.status === 'running'" class="btn amber" @click="store.pauseTask()">暂停学习</button>
          <button v-if="session?.status === 'paused' && session.task_id === task.id" class="btn" @click="resume">继续学习</button>
          <button v-if="session && session.task_id === task.id" class="btn secondary" @click="store.endTask()">结束计时</button>
          <button v-if="status !== 'completed'" class="btn coral" @click="finish">完成任务</button>
        </div>
        <p v-if="timeUp" class="banner">预计时间到了，可以完成任务，也可以继续学习。</p>
        <p v-if="session?.status === 'running'" class="muted keep-awake">学习进行中，屏幕会尽量保持常亮。</p>
        <p v-if="status === 'completed'" class="banner ok">这项任务已经完成。再次进入也不会重复发放积分。</p>
        <p v-if="store.error" class="banner error">{{ store.error }}</p>
        <p v-if="store.notice" class="banner ok">{{ store.notice }}</p>
      </div>
      <div v-if="custom && status !== 'completed'" class="manage">
        <template v-if="confirmingDelete">
          <span>删除后，这项作业的计时记录也会一起清掉。</span>
          <button class="btn coral" type="button" @click="remove">确认删除</button>
          <button class="btn ghost" type="button" @click="confirmingDelete = false">取消</button>
        </template>
        <template v-else>
          <button class="btn ghost" type="button" @click="editing = true">修改</button>
          <button class="btn ghost" type="button" :disabled="Boolean(session)" @click="confirmingDelete = true">
            {{ session ? '结束计时后可删除' : '删除' }}
          </button>
        </template>
      </div>
      <p v-if="manageError" class="banner error" role="alert">{{ manageError }}</p>
    </section>
    <CustomTaskDialog v-if="editing" :task="task" @close="editing = false" />
  </main>
  <main v-else class="page">
    <p class="banner error">没有找到这项任务，可能今日作业已经更新。</p>
    <router-link class="btn" to="/child">返回首页</router-link>
  </main>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { isCustomTask } from '../../shared/utils/ids'
import CustomTaskDialog from '../components/CustomTaskDialog.vue'
import { useChildStore } from '../stores/childStore'
import { formatDuration } from '../../shared/utils/datetime'
import { resolveTaskPoints } from '../../shared/utils/points'
import { statusLabel } from '../../shared/services/learningService'
import TomatoClock from '../components/TomatoClock.vue'
import { unlockAudio } from '../../shared/utils/sound'
import { requestStudyWakeLock } from '../../shared/services/wakeLockService'

const store = useChildStore()
const route = useRoute()
const router = useRouter()
const editing = ref(false)
const confirmingDelete = ref(false)
const manageError = ref('')
const focusMode = ref(store.settings.preferFocusMode)
const task = computed(() => store.tasks.find((item) => item.id === route.params.taskId))
const custom = computed(() => Boolean(task.value && isCustomTask(task.value.id)))
const status = computed(() => (task.value ? store.progressMap[task.value.id]?.status || 'pending' : 'pending'))
const session = computed(() => {
  const current = store.activeSession
  if (!current || !task.value) return null
  return current.task_id === task.value.id ? current : null
})
const points = computed(() => (task.value ? resolveTaskPoints(task.value, store.rules) : 0))
const learnedSeconds = computed(() => {
  if (session.value) return store.liveSeconds
  return task.value ? store.progressMap[task.value.id]?.total_duration_seconds || 0 : 0
})
const displaySeconds = computed(() => (session.value ? store.liveSeconds : learnedSeconds.value))
const targetSeconds = computed(() => {
  if (!task.value) return 0
  const minutes = session.value?.focus_mode || focusMode.value ? store.rules.focus_minutes : task.value.estimated_minutes
  return minutes * 60
})
const timeUp = computed(() => Boolean(session.value) && displaySeconds.value >= targetSeconds.value && targetSeconds.value > 0)

function toggleFocus(event: Event) {
  focusMode.value = (event.target as HTMLInputElement).checked
}

async function start() {
  if (!task.value) return
  await unlockAudio()
  await store.startTask(task.value, focusMode.value)
  await requestStudyWakeLock()
}

async function resume() {
  await unlockAudio()
  await store.resumeTask()
  await requestStudyWakeLock()
}

async function remove() {
  if (!task.value) return
  manageError.value = ''
  try {
    await store.removeCustomTask(task.value.id)
    await router.replace('/child')
  } catch (err) {
    manageError.value = err instanceof Error ? err.message : '删除失败'
  } finally {
    confirmingDelete.value = false
  }
}

async function finish() {
  if (!task.value) return
  await store.finishTask(task.value)
}
</script>

<style scoped>
.detail { margin-top: 16px; padding: 22px; display: grid; gap: 14px; background: #fffdf8; }
h1 { margin: 0; font-size: clamp(30px, 5vw, 44px); }
.meta { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.meta div { background: #fff1cc; border: 3px solid var(--line); border-radius: 18px; padding: 12px; }
.meta span { display: block; color: var(--ink-soft); }
.timer {
  padding: 18px 12px 12px;
  border-radius: 32px;
  background:
    radial-gradient(circle at 20% 10%, rgba(255, 255, 255, 0.7), transparent 24%),
    linear-gradient(180deg, #fff7ea, #ffe1c4);
  border: 3px solid var(--line);
}
.focus-toggle { justify-content: center; font-weight: 700; }
.keep-awake { text-align: center; margin: 0; }
.tags { gap: 8px; }
.chip.temp { background: #d6ecff; }
.manage { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 10px; }
.manage .btn { min-height: 42px; border-width: 2px; font-size: 15px; box-shadow: none; }
.actions { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
@media (max-width: 720px) {
  .meta, .actions { grid-template-columns: 1fr; }
}
</style>
