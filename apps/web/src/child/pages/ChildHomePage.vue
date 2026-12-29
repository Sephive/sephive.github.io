<template>
  <main class="page">
    <header class="hero card">
      <div class="hero-top">
        <div>
          <p class="muted">{{ displayDate }}</p>
          <h1>{{ store.settings.nickname }}，今天也一起加油</h1>
        </div>
        <WeatherBadge />
      </div>

      <section class="honor">
        <p class="honor-title">今日光荣榜</p>
        <div class="stats">
          <div class="medal progress">
            <span>完成进度</span>
            <strong>{{ store.completedCount }}/{{ store.tasks.length }}</strong>
          </div>
          <div class="medal time">
            <span>今日学习</span>
            <strong>{{ formatDuration(todaySeconds) }}</strong>
          </div>
          <div class="medal points">
            <span>可用积分</span>
            <strong>{{ store.points.balance }}</strong>
          </div>
          <div class="medal earned">
            <span>今日获得</span>
            <strong>+{{ store.todayEarned }}</strong>
          </div>
        </div>
      </section>

      <div class="row space">
        <router-link class="btn amber" to="/child/rewards">去奖励中心</router-link>
        <button class="btn ghost" @click="store.loadAssignment()">刷新作业</button>
      </div>
    </header>

    <p v-if="store.notice" class="banner ok">{{ store.notice }}</p>
    <p v-if="store.offline" class="banner">当前离线或网络不稳定，正在显示已缓存的作业。</p>
    <p v-if="store.error" class="banner error">{{ store.error }}</p>
    <p v-if="!store.ready || store.loading" class="muted">正在读取今日作业…</p>

    <section v-for="group in store.taskGroups" :key="group.subject.id" class="subject-block">
      <header class="subject-head">
        <h2>{{ group.subject.icon }} {{ group.subject.name }}</h2>
        <span>{{ groupDone(group.tasks) }}/{{ group.tasks.length }} 完成</span>
      </header>
      <article
        v-for="task in group.tasks"
        :key="task.id"
        class="task card"
        :class="`tone-${statusOf(task.id)}`"
        @click="openTask(task.id)"
      >
        <div class="row space">
          <span class="chip">{{ store.subjectIcon(task.subject) }} {{ store.subjectName(task.subject) }}</span>
          <span class="chip" :class="`status-${statusOf(task.id)}`">{{ statusLabel(statusOf(task.id)) }}</span>
        </div>
        <h3>{{ task.title }}</h3>
        <p class="muted prewrap">{{ task.description }}</p>
        <div class="row space">
          <span>预计 {{ task.estimated_minutes }} 分钟</span>
          <strong>{{ taskPoints(task) }} 积分</strong>
        </div>
        <button class="btn block" @click.stop="openTask(task.id)">
          {{ statusOf(task.id) === 'completed' ? '查看完成情况' : '开始学习' }}
        </button>
      </article>
    </section>
    <p v-if="store.ready && !store.loading && store.tasks.length === 0" class="card empty">今天还没有发布作业。请稍后再刷新，或请家长确认是否已经上传。</p>
  </main>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useChildStore } from '../stores/childStore'
import { formatDisplayDate, formatDuration } from '../../shared/utils/datetime'
import { resolveTaskPoints } from '../../shared/utils/points'
import { statusLabel } from '../../shared/services/learningService'
import type { AssignmentItem, TaskStatus } from '../../shared/types/models'
import WeatherBadge from '../components/WeatherBadge.vue'

const store = useChildStore()
const router = useRouter()
const displayDate = computed(() => formatDisplayDate(store.date))
const todaySeconds = computed(() => store.stats?.todaySeconds || 0)

function statusOf(taskId: string): TaskStatus {
  return store.progressMap[taskId]?.status || 'pending'
}

function groupDone(tasks: AssignmentItem[]) {
  return tasks.filter((task) => statusOf(task.id) === 'completed').length
}

function taskPoints(task: AssignmentItem) {
  return resolveTaskPoints(task, store.rules)
}

function openTask(taskId: string) {
  router.push(`/child/task/${taskId}`)
}
</script>

<style scoped>
.hero {
  padding: 22px;
  display: grid;
  gap: 16px;
  background:
    radial-gradient(circle at 92% 18%, #ffe08a 0 28px, transparent 29px),
    #fffdf8;
}
.hero-top {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}
h1 { margin: 6px 0 0; font-size: clamp(28px, 5vw, 42px); }
.honor {
  padding: 16px;
  border: 3px solid var(--line);
  border-radius: 24px;
  background: linear-gradient(180deg, #ffe08a, #ffb703);
}
.honor-title {
  margin: 0 0 12px;
  font-family: "ZCOOL XiaoWei", serif;
  font-size: 28px;
}
.stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}
.medal {
  background: #fffdf8;
  border: 3px solid var(--line);
  border-radius: 18px;
  padding: 12px;
  text-align: center;
}
.medal span { display: block; color: var(--ink-soft); font-size: 13px; font-weight: 700; }
.medal strong { display: block; margin-top: 6px; font-size: 28px; }
.subject-block { margin-top: 22px; display: grid; gap: 12px; }
.subject-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.subject-head h2 { margin: 0; font-size: 28px; }
.task { padding: 18px; display: grid; gap: 10px; }
.task h3 { margin: 0; font-size: 26px; }
.tone-pending { background: #fffdf8; }
.tone-in_progress { background: #fff3c4; }
.tone-paused { background: #ffe0b0; }
.tone-completed { background: #d9f2df; }
.empty { padding: 24px; margin-top: 18px; }
@media (max-width: 800px) {
  .hero-top, .stats { grid-template-columns: 1fr; display: grid; }
}
</style>
