<template>
  <main class="page">
    <header class="hero">
      <div class="profile">
        <ChildAvatar />
        <div class="profile-main">
          <h1>{{ store.settings.nickname }}</h1>
          <div class="profile-meta">
            <span class="muted">{{ displayDate }}</span>
            <WeatherBadge compact />
          </div>
        </div>
        <router-link class="progress-btn" to="/child/progress">查看学习动态</router-link>
      </div>
      <p class="subtitle" :title="quoteTitle">{{ dailyQuote }}</p>

      <section class="honor">
        <div class="stat">
          <strong>{{ store.todayEarned }}</strong>
          <span>今日积分</span>
        </div>
        <div class="stat">
          <strong>{{ store.points.balance }}</strong>
          <span>可用积分</span>
        </div>
        <div class="stat">
          <strong>{{ store.points.earned }}</strong>
          <span>累计积分</span>
        </div>
        <div class="stat">
          <strong>{{ badgeCount }} <i class="medal-icon" aria-hidden="true">🏅</i></strong>
          <span>达人徽章</span>
        </div>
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
      <article
        v-for="task in orderedTasks"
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
import { formatDisplayDate, formatDuration } from '../../shared/utils/datetime'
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
const displayDate = computed(() => formatDisplayDate(store.date))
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
.hero {
  display: grid;
  gap: 10px;
  padding: 4px 2px 0;
}
.profile {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 14px;
  align-items: center;
}
.profile-main { min-width: 0; display: grid; gap: 4px; }
h1 { margin: 0; font-size: clamp(26px, 4vw, 34px); line-height: 1.15; }
.subtitle {
  margin: 0;
  color: var(--ink-soft);
  font-size: 16px;
  font-weight: 700;
  line-height: 1.45;
}
.profile-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.progress-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 42px;
  padding: 0 16px;
  border-radius: 999px;
  background: #f08a1a;
  color: #fff;
  font-weight: 800;
  box-shadow: 0 3px 0 #c56a0d;
  white-space: nowrap;
}
.honor {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  padding: 14px 6px;
  border-radius: 22px;
  background: #fff6e8;
}
.stat {
  text-align: center;
  padding: 0 6px;
  border-right: 1px solid #ead9c4;
}
.stat:last-child { border-right: 0; }
.stat strong {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: #f08a1a;
  font-size: 28px;
  line-height: 1;
  font-weight: 800;
}
.stat span {
  display: block;
  margin-top: 8px;
  color: var(--ink-soft);
  font-size: 13px;
  font-weight: 700;
}
.medal-icon { font-style: normal; font-size: 16px; }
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
  .hero { gap: 10px; padding: 0; }
  .profile {
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: 10px;
    align-items: start;
  }
  .progress-btn {
    min-height: 36px;
    padding: 0 10px;
    font-size: 12px;
    margin-top: 6px;
  }
  h1 { font-size: 22px; }
  .subtitle { font-size: 14px; }
  .honor { padding: 12px 2px; border-radius: 18px; }
  .stat strong { font-size: 22px; }
  .stat span { font-size: 12px; margin-top: 6px; }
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
