<template>
  <main class="page">
    <header class="hero">
      <section class="welcome">
        <div class="welcome-side">
          <ChildAvatar :badge="false" />
          <div class="welcome-copy">
            <h1>欢迎回来，{{ store.settings.nickname }}！</h1>
            <p class="day-line">今天是自主学习的第 <strong>{{ learningDay }}</strong> 天</p>
            <div class="welcome-meta">
              <span class="date">{{ shortDate }}</span>
              <WeatherBadge compact />
            </div>
          </div>
        </div>
        <p class="quote">
          <span class="quote-label">{{ quoteTitle === '每日一句' ? quoteTitle : `今日${quoteTitle}` }}</span>
          {{ dailyQuote }}
        </p>
      </section>

      <section class="stats" aria-label="学习数据">
        <div class="stat"><span class="stat-icon" aria-hidden="true">🏆</span><strong>{{ store.points.balance }}</strong><span>可用积分</span></div>
        <div class="stat"><span class="stat-icon" aria-hidden="true">⭐</span><strong>{{ store.points.earned }}</strong><span>总积分</span></div>
        <div class="stat"><span class="stat-icon" aria-hidden="true">🔥</span><strong>{{ badgeCount }}</strong><span>连续天数</span></div>
        <div class="stat"><span class="stat-icon" aria-hidden="true">✅</span><strong>{{ store.completedCount }}/{{ store.tasks.length }}</strong><span>今日打卡</span></div>
      </section>
    </header>


    <p v-if="store.notice" class="banner ok">{{ store.notice }}</p>
    <p v-if="store.offline" class="banner">当前离线或网络不稳定，正在显示已缓存的作业。</p>
    <p v-if="store.error" class="banner error">{{ store.error }}</p>
    <p v-if="!store.ready || store.loading" class="muted">正在读取今日作业…</p>

    <section v-if="store.ready && !store.loading && store.tasks.length" class="action-card card">
      <template v-if="nextTask">
        <div class="action-copy">
          <p class="action-label">下一步</p>
          <h2>{{ nextTask.title }}</h2>
          <div class="action-meta">
            <span class="chip">{{ store.subjectIcon(nextTask.subject) }} {{ store.subjectName(nextTask.subject) }}</span>
            <span v-if="nextTask.priority === 'high'" class="chip high">重点</span>
            <span class="chip">预计 {{ nextTask.estimated_minutes }} 分</span>
            <span class="chip">{{ taskPoints(nextTask) }} 积分</span>
          </div>
          <p class="remain">今日还剩 {{ remainingMinutes }} 分钟预计作业</p>
        </div>
        <button class="btn action-btn" :disabled="startingNext" @click="startNext">
          {{ startingNext ? '准备中…' : nextActionLabel }}
        </button>
      </template>
      <template v-else>
        <div class="action-copy">
          <p class="action-label">今日完成</p>
          <h2>今天的作业都完成了</h2>
          <p class="remain">可以去看看奖励，或再复习一下今天学过的内容。</p>
        </div>
        <router-link class="btn action-btn amber" to="/child/rewards">去看奖励</router-link>
      </template>
    </section>

    <section class="homework">
      <header class="homework-head">
        <h2>今日作业</h2>
        <div class="homework-tools">
          <span>{{ store.completedCount }}/{{ store.tasks.length }}</span>
          <span v-if="remainingMinutes > 0" class="remain-chip">剩余约 {{ remainingMinutes }} 分</span>
          <button class="refresh" type="button" @click="store.loadAssignment()">刷新</button>
          <button class="refresh add" type="button" :disabled="!store.ready" @click="addingTask = true">+ 添加作业</button>
        </div>
      </header>
      <template v-for="group in taskGroups" :key="group.id">
      <h3 class="group-head">
        <span>{{ group.icon }} {{ group.name }}</span>
        <small>{{ group.done }}/{{ group.tasks.length }}</small>
      </h3>
      <article
        v-for="task in group.tasks"
        :key="task.id"
        class="task-row"
        :class="`tone-${statusOf(task.id)}`"
        @click="openTask(task.id)"
      >
        <span class="check" :class="{ done: statusOf(task.id) === 'completed' }">
          {{ statusOf(task.id) === 'completed' ? '✓' : '' }}
        </span>
        <div class="task-main">
          <strong>{{ task.title }}</strong>
          <div class="meta">
            <span v-if="isCustomTask(task.id)" class="chip temp">临时</span>
            <span class="chip">{{ store.subjectIcon(task.subject) }} {{ store.subjectName(task.subject) }}</span>
            <span v-if="task.priority === 'high'" class="chip high">重点</span>
            <span class="chip">{{ task.estimated_minutes }}分</span>
            <span class="chip">{{ taskPoints(task) }} 积分</span>
            <span v-if="statusOf(task.id) === 'completed'" class="chip used">用时 {{ formatDuration(durationOf(task.id)) }}</span>
          </div>
          <p v-if="task.description" class="desc">{{ task.description }}</p>
        </div>
        <button class="btn start" :class="{ done: statusOf(task.id) === 'completed' }" @click.stop="openTask(task.id)">
          {{ actionLabel(task.id) }}
        </button>
      </article>
      </template>
      <p v-if="store.ready && !store.loading && store.tasks.length === 0" class="card empty">今天还没有发布作业。请稍后再刷新，或点「添加作业」自己加一项。</p>
    </section>

    <CustomTaskDialog v-if="addingTask" @close="addingTask = false" />

    <section class="links card" :class="{ locked: !linksUnlocked }">
      <h2>友情链接</h2>
      <p class="muted">{{ linksHint }}</p>
      <div class="link-grid" :aria-disabled="!linksUnlocked">
        <a
          v-for="link in friendLinks"
          :key="link.id"
          class="link-card"
          :class="{ locked: !linksUnlocked }"
          :href="linksUnlocked ? link.url : undefined"
          :target="linksUnlocked ? '_blank' : undefined"
          :rel="linksUnlocked ? 'noopener noreferrer' : undefined"
          :tabindex="linksUnlocked ? undefined : -1"
          :aria-disabled="!linksUnlocked"
          @click="onFriendLinkClick($event)"
        >
          <span class="link-icon">{{ link.icon }}</span>
          <strong>{{ link.name }}</strong>
          <span class="muted">{{ link.description }}</span>
        </a>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useChildStore } from '../stores/childStore'
import { daysBetween, formatDuration, formatShortDate, localDateOf } from '../../shared/utils/datetime'
import { resolveTaskPoints } from '../../shared/utils/points'
import type { AssignmentItem, TaskStatus } from '../../shared/types/models'
import WeatherBadge from '../components/WeatherBadge.vue'
import ChildAvatar from '../components/ChildAvatar.vue'
import CustomTaskDialog from '../components/CustomTaskDialog.vue'
import { isCustomTask } from '../../shared/utils/ids'
import { friendLinks } from '../data/friendLinks'
import { DAILY_QUOTE_FALLBACK, loadDailyQuote } from '../../shared/services/dailyQuoteService'
import { unlockAudio } from '../../shared/utils/sound'
import { requestStudyWakeLock } from '../../shared/services/wakeLockService'

const store = useChildStore()
const router = useRouter()
const shortDate = computed(() => formatShortDate(store.date))
const learningDay = computed(() => {
  const first = store.settings.firstUsedAt
  const start = first ? localDateOf(first) : store.date
  return Math.max(1, daysBetween(start, store.date) + 1)
})
const badgeCount = computed(() => store.stats?.streak || 0)
const dailyQuote = ref(DAILY_QUOTE_FALLBACK)
const quoteTitle = ref('每日一句')
const startingNext = ref(false)
const addingTask = ref(false)
const orderedTasks = computed(() =>
  store.tasks.slice().sort((a, b) => {
    const aDone = statusOf(a.id) === 'completed' ? 1 : 0
    const bDone = statusOf(b.id) === 'completed' ? 1 : 0
    if (aDone !== bDone) return aDone - bDone
    return a.sort_order - b.sort_order
  }),
)
// 阅读和其他学科都归到「其他」。
const GROUP_IDS = ['chinese', 'math', 'english']
const taskGroups = computed(() => {
  const groups = GROUP_IDS.map((id) => ({ id, name: store.subjectName(id), icon: store.subjectIcon(id), tasks: [] as AssignmentItem[] }))
  const other = { id: 'other', name: '其他', icon: store.subjectIcon('other'), tasks: [] as AssignmentItem[] }
  for (const task of orderedTasks.value) {
    (groups.find((group) => group.id === task.subject) || other).tasks.push(task)
  }
  return [...groups, other]
    .filter((group) => group.tasks.length > 0)
    .map((group) => ({ ...group, done: group.tasks.filter((task) => statusOf(task.id) === 'completed').length }))
})
const nextTask = computed(() => {
  const active = store.activeSession
  if (active) {
    const current = store.tasks.find((task) => task.id === active.task_id)
    if (current && statusOf(current.id) !== 'completed') return current
  }
  return orderedTasks.value.find((task) => statusOf(task.id) !== 'completed') || null
})
const remainingMinutes = computed(() =>
  store.tasks
    .filter((task) => statusOf(task.id) !== 'completed')
    .reduce((sum, task) => sum + task.estimated_minutes, 0),
)
const nextActionLabel = computed(() => {
  if (!nextTask.value) return '立即开始'
  const status = statusOf(nextTask.value.id)
  if (status === 'in_progress' || status === 'paused' || store.activeSession?.task_id === nextTask.value.id) {
    return '继续学习'
  }
  return '立即开始'
})
const linksUnlocked = computed(() => {
  if (!store.ready || store.loading) return false
  if (store.tasks.length === 0) return true
  return store.completedCount >= store.tasks.length
})
const linksHint = computed(() =>
  linksUnlocked.value
    ? '今日任务已完成，可以去这些学习网站看看。'
    : '先完成今日全部作业，完成后才能打开这些学习网站。',
)

onMounted(async () => {
  const quote = await loadDailyQuote(store.date)
  dailyQuote.value = quote.text
  quoteTitle.value = quote.title || '每日一句'
})

function statusOf(taskId: string): TaskStatus {
  return store.progressMap[taskId]?.status || 'pending'
}

function durationOf(taskId: string) {
  return store.progressMap[taskId]?.total_duration_seconds || 0
}

function taskPoints(task: AssignmentItem) {
  return resolveTaskPoints(task, store.rules)
}

function actionLabel(taskId: string) {
  const status = statusOf(taskId)
  if (status === 'completed') return '已完成'
  if (status === 'in_progress' || status === 'paused') return '继续'
  return '开始学习'
}

function onFriendLinkClick(event: MouseEvent) {
  if (linksUnlocked.value) return
  event.preventDefault()
  event.stopPropagation()
}

function openTask(taskId: string) {
  router.push(`/child/task/${taskId}`)
}

async function startNext() {
  const task = nextTask.value
  if (!task || startingNext.value) return
  startingNext.value = true
  try {
    await unlockAudio()
    const active = store.activeSession
    if (active?.task_id === task.id) {
      if (active.status === 'paused') await store.resumeTask()
    } else {
      await store.startTask(task, store.settings.preferFocusMode)
    }
    await requestStudyWakeLock()
    router.push(`/child/task/${task.id}`)
  } catch {
    router.push(`/child/task/${task.id}`)
  } finally {
    startingNext.value = false
  }
}
</script>

<style scoped>
.hero { display: grid; gap: 12px; }
.welcome {
  position: relative;
  min-height: 148px;
  padding: 18px 20px;
  border-radius: 28px;
  background: linear-gradient(135deg, #fff4d2 0%, #ffe3b8 100%);
  border: 3px solid var(--line);
  color: var(--ink);
  box-shadow: var(--shadow);
}
.welcome-side { display: flex; align-items: center; gap: 18px; }
.welcome :deep(.avatar) { border-color: #f0c14d; box-shadow: 0 0 0 4px #fffdf8; }
.welcome-copy { min-width: 0; display: grid; gap: 6px; }
.welcome h1, .stat strong {
  font-family: "Noto Sans SC", "PingFang SC", sans-serif;
  font-weight: 900;
  letter-spacing: 0;
}
.welcome h1 { margin: 0; font-size: clamp(24px, 3.4vw, 32px); line-height: 1.2; color: var(--ink); }
.day-line { margin: 0; font-size: 17px; font-weight: 700; color: var(--ink-soft); }
.day-line strong { font-size: 22px; color: #e07a12; }
.welcome-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; font-weight: 700; }
.date { font-size: 16px; letter-spacing: 0.02em; }
.welcome :deep(.weather) { background: #fffdf8; border-color: var(--line); color: var(--ink); }
.welcome :deep(.weather small) { color: var(--ink-soft); }
.quote {
  margin: 12px 0 0;
  padding-top: 10px;
  border-top: 2px dashed rgba(58, 42, 34, 0.18);
  color: var(--ink);
  font-size: 15px;
  font-weight: 700;
  line-height: 1.45;
}
.quote-label {
  margin-right: 8px;
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--amber);
  color: var(--ink);
  font-size: 12px;
  font-weight: 800;
}
.stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
.stat {
  display: grid;
  justify-items: center;
  gap: 4px;
  padding: 12px 6px;
  border-radius: 22px;
  background: #fffdf8;
  border: 3px solid var(--line);
  box-shadow: 0 4px 0 rgba(58, 42, 34, 0.1);
  text-align: center;
}
.stat-icon { font-size: 26px; line-height: 1; }
.stat strong { font-size: 28px; line-height: 1.1; color: var(--ink); }
.stat span:last-child { color: var(--ink-soft); font-size: 13px; font-weight: 700; }
.action-card {
  margin-top: 14px;
  padding: 16px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 14px;
  align-items: center;
  background: #fff7ea;
}
.action-copy { min-width: 0; display: grid; gap: 6px; }
.action-label {
  margin: 0;
  color: var(--ink-soft);
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 0.04em;
}
.action-card h2 {
  margin: 0;
  font-size: clamp(22px, 4vw, 30px);
  line-height: 1.2;
}
.action-meta { display: flex; flex-wrap: wrap; gap: 6px; }
.remain {
  margin: 0;
  color: var(--ink-soft);
  font-size: 14px;
  font-weight: 700;
}
.action-btn {
  min-width: 132px;
  min-height: 52px;
  font-size: 16px;
}
.homework { margin-top: 14px; display: grid; gap: 8px; }
.group-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin: 6px 4px 0;
  font-family: "Noto Sans SC", "PingFang SC", sans-serif;
  font-size: 17px;
  font-weight: 900;
}
.group-head small { color: var(--ink-soft); font-size: 13px; font-weight: 800; }
.homework-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.homework-head h2 { margin: 0; font-size: 24px; white-space: nowrap; }
.homework-tools {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.remain-chip {
  min-height: 32px;
  padding: 0 10px;
  border-radius: 999px;
  background: #fff3c4;
  border: 2px solid var(--line);
  font-size: 13px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
}
.refresh {
  min-height: 32px;
  padding: 0 10px;
  border: 2px solid var(--line);
  border-radius: 999px;
  background: #fff;
  font-size: 13px;
  font-weight: 800;
}
.refresh.add { background: var(--amber); }
.refresh:disabled { opacity: 0.5; }
.task-row {
  display: grid;
  grid-template-columns: 36px 1fr auto;
  gap: 10px;
  align-items: center;
  padding: 10px 12px;
  border: 3px solid var(--line);
  border-radius: 18px;
  background: #fffdf8;
  box-shadow: 0 3px 0 rgba(58, 42, 34, 0.1);
}
.task-main { min-width: 0; display: grid; gap: 4px; }
.task-main strong { font-size: 18px; }
.meta { display: flex; flex-wrap: wrap; gap: 6px; }
.chip { min-height: 24px; padding: 2px 8px; font-size: 12px; }
.chip.temp { background: #d6ecff; }
.chip.high { background: #ffd0c8; }
.chip.used { background: #d9f2df; }
.desc {
  margin: 0;
  color: var(--ink-soft);
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.check {
  width: 32px;
  height: 32px;
  border: 3px solid var(--line);
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: #fff;
  font-weight: 800;
}
.check.done { background: #2f8f4e; color: #fff; }
.start { min-height: 40px; padding: 0 12px; font-size: 14px; white-space: nowrap; }
.start.done { background: #d9f2df; color: var(--forest-deep); box-shadow: none; }
.tone-in_progress { background: #fff3c4; }
.tone-paused { background: #ffe0b0; }
.tone-completed { background: #eef8ef; }
.empty { padding: 16px; }
.links { margin-top: 16px; padding: 14px; display: grid; gap: 8px; }
.links h2 { margin: 0; font-size: 22px; }
.links.locked .muted { color: #8a7a5a; }
.link-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.link-card {
  display: grid;
  gap: 4px;
  padding: 10px;
  border: 3px solid var(--line);
  border-radius: 16px;
  background: #eef8ff;
  transition: opacity 0.2s ease, filter 0.2s ease, background 0.2s ease;
}
.link-card.locked {
  background: #f0ebe3;
  opacity: 0.55;
  filter: grayscale(0.55);
  cursor: not-allowed;
  pointer-events: none;
  text-decoration: none;
}
.link-icon { font-size: 22px; }
.link-card strong { font-size: 16px; }
@media (max-width: 800px) {
  .hero { gap: 10px; }
  .welcome { padding: 14px; min-height: 0; border-radius: 22px; }
  .welcome-side { gap: 12px; }
  .welcome h1 { font-size: 20px; }
  .day-line { font-size: 14px; }
  .day-line strong { font-size: 18px; }
  .date { font-size: 13px; }
  .quote { margin-top: 10px; font-size: 13px; }
  .stats { gap: 6px; }
  .stat { padding: 8px 2px; border-radius: 16px; border-width: 2px; }
  .stat-icon { font-size: 20px; }
  .stat strong { font-size: 20px; }
  .stat span:last-child { font-size: 11px; }
  .link-grid { grid-template-columns: 1fr; }
  .action-card {
    grid-template-columns: 1fr;
    padding: 14px;
  }
  .action-btn { width: 100%; }
  .task-row {
    grid-template-columns: 28px minmax(0, 1fr) auto;
    padding: 8px 10px;
    gap: 8px;
  }
  .task-main strong { font-size: 16px; }
  .desc { display: none; }
  .meta { flex-wrap: wrap; gap: 4px; overflow: hidden; }
  .chip { min-height: 20px; padding: 1px 6px; font-size: 11px; white-space: nowrap; }
  .start {
    grid-column: auto;
    min-height: 36px;
    padding: 0 10px;
    font-size: 13px;
  }
}
</style>
