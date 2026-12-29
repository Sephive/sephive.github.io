<template>
  <main class="page">
    <header class="hero card">
      <div>
        <p class="muted">{{ displayDate }}</p>
        <h1>{{ store.settings.nickname }}，今天也一起加油</h1>
      </div>
      <div class="stats">
        <div><span>进度</span><strong>{{ store.completedCount }}/{{ store.tasks.length }}</strong></div>
        <div><span>今日学习</span><strong>{{ formatDuration(todaySeconds) }}</strong></div>
        <div><span>可用积分</span><strong>{{ store.points.balance }}</strong></div>
        <div><span>今日获得</span><strong>{{ store.todayEarned }}</strong></div>
      </div>
      <div class="row space">
        <router-link class="btn amber" to="/child/rewards">去奖励中心</router-link>
        <button class="btn ghost" @click="store.loadAssignment()">刷新作业</button>
      </div>
    </header>

    <p v-if="store.notice" class="banner ok">{{ store.notice }}</p>
    <p v-if="store.offline" class="banner">当前离线或网络不稳定，正在显示已缓存的作业。</p>
    <p v-if="store.error" class="banner error">{{ store.error }}</p>
    <p v-if="!store.ready || store.loading" class="muted">正在读取今日作业…</p>

    <section class="stack" style="margin-top: 18px;">
      <article v-for="task in store.tasks" :key="task.id" class="task card" @click="openTask(task.id)">
        <div class="row space">
          <span class="chip">{{ store.subjectIcon(task.subject) }} {{ store.subjectName(task.subject) }}</span>
          <span class="chip" :class="`status-${statusOf(task.id)}`">{{ statusLabel(statusOf(task.id)) }}</span>
        </div>
        <h2>{{ task.title }}</h2>
        <p class="muted prewrap">{{ task.description }}</p>
        <div class="row space">
          <span>预计 {{ task.estimated_minutes }} 分钟</span>
          <strong>{{ taskPoints(task) }} 积分</strong>
        </div>
        <button class="btn block" @click.stop="openTask(task.id)">
          {{ statusOf(task.id) === 'completed' ? '查看完成情况' : '开始学习' }}
        </button>
      </article>
      <p v-if="store.ready && !store.loading && store.tasks.length === 0" class="card empty">今天还没有发布作业。请稍后再刷新，或请家长确认是否已经上传。</p>
    </section>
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

const store = useChildStore()
const router = useRouter()
const displayDate = computed(() => formatDisplayDate(store.date))
const todaySeconds = computed(() => store.stats?.todaySeconds || 0)

function statusOf(taskId: string): TaskStatus {
  return store.progressMap[taskId]?.status || 'pending'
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
h1 { margin: 6px 0 0; font-size: clamp(28px, 5vw, 42px); }
.stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}
.stats div {
  background: #fff1cc;
  border: 3px solid var(--line);
  border-radius: 18px;
  padding: 12px;
}
.stats span { display: block; color: var(--ink-soft); font-size: 13px; }
.stats strong { font-size: 22px; }
.task { padding: 18px; display: grid; gap: 10px; background: #fffdf8; }
.task h2 { margin: 0; font-size: 26px; }
.empty { padding: 24px; }
@media (max-width: 800px) {
  .stats { grid-template-columns: repeat(2, 1fr); }
}
</style>
