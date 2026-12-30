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

    <section class="homework">
      <header class="homework-head">
        <h2>今日作业</h2>
        <div class="homework-tools">
          <span>{{ store.completedCount }}/{{ store.tasks.length }}</span>
          <button class="refresh" type="button" @click="store.loadAssignment()">刷新</button>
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
      <p v-if="store.ready && !store.loading && store.tasks.length === 0" class="card empty">今天还没有发布作业。请稍后再刷新，或请家长确认是否已经上传。</p>
    </section>

    <section class="links card">
      <h2>友情链接</h2>
      <p class="muted">学完今日任务后，也可以去这些学习网站看看。</p>
      <div class="link-grid">
        <a
          v-for="link in friendLinks"
          :key="link.id"
          class="link-card"
          :href="link.url"
          target="_blank"
          rel="noopener noreferrer"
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
import { friendLinks } from '../data/friendLinks'
import { DAILY_QUOTE_FALLBACK, loadDailyQuote } from '../../shared/services/dailyQuoteService'

const store = useChildStore()
const router = useRouter()
const displayDate = computed(() => formatDisplayDate(store.date))
const badgeCount = computed(() => store.stats?.streak || 0)
const dailyQuote = ref(DAILY_QUOTE_FALLBACK)
const quoteTitle = ref('每日一句')
const orderedTasks = computed(() =>
  store.tasks.slice().sort((a, b) => {
    const aDone = statusOf(a.id) === 'completed' ? 1 : 0
    const bDone = statusOf(b.id) === 'completed' ? 1 : 0
    if (aDone !== bDone) return aDone - bDone
    return a.sort_order - b.sort_order
  }),
)

onMounted(async () => {
  const quote = await loadDailyQuote(store.date)
  dailyQuote.value = quote.text
  quoteTitle.value = [quote.author, quote.title].filter(Boolean).join(' · ') || '每日一句'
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

function openTask(taskId: string) {
  router.push(`/child/task/${taskId}`)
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
.homework { margin-top: 14px; display: grid; gap: 8px; }
.homework-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.homework-head h2 { margin: 0; font-size: 24px; }
.homework-tools {
  display: flex;
  align-items: center;
  gap: 8px;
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
  .task-row {
    grid-template-columns: 28px minmax(0, 1fr) auto;
    padding: 8px 10px;
    gap: 8px;
  }
  .task-main strong { font-size: 16px; }
  .desc { display: none; }
  .meta { flex-wrap: nowrap; gap: 4px; overflow: hidden; }
  .chip { min-height: 20px; padding: 1px 6px; font-size: 11px; }
  .start {
    grid-column: auto;
    min-height: 36px;
    padding: 0 10px;
    font-size: 13px;
  }
}
</style>
