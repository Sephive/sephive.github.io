<template>
  <main class="page">
    <section class="card panel">
      <h1>学习进度</h1>
      <p class="muted">这些数字只来自这台设备上的本地记录。</p>
      <div class="grid">
        <div><span>今日完成</span><strong>{{ store.stats?.todayCompleted || 0 }}/{{ store.tasks.length }}</strong></div>
        <div><span>今日学习</span><strong>{{ formatDuration(store.stats?.todaySeconds || 0) }}</strong></div>
        <div><span>本周学习</span><strong>{{ formatDuration(store.stats?.weekSeconds || 0) }}</strong></div>
        <div><span>连续学习</span><strong>{{ store.stats?.streak || 0 }} 天</strong></div>
      </div>
      <p class="muted">连续学习天数：从今天往前计算，当天至少完成 1 项任务才计入；如果今天还没完成，则从昨天开始往前数。</p>
    </section>

    <section class="card panel">
      <h2>各学科学习时间</h2>
      <div v-for="subject in store.subjects.items" :key="subject.id" class="subject-row">
        <span>{{ subject.icon }} {{ subject.name }}</span>
        <strong>{{ formatDuration(store.stats?.subjectSeconds[subject.id] || 0) }}</strong>
      </div>
    </section>

    <section class="card panel">
      <h2>最近学习记录</h2>
      <article v-for="session in store.stats?.recentSessions || []" :key="session.id" class="record">
        <strong>{{ session.assignment_date }} · {{ store.stats?.taskTitles?.[session.id] || session.task_id }}</strong>
        <span>{{ formatDuration(session.duration_seconds) }} · {{ session.status === 'ended' ? '已结束' : '未结束' }}</span>
      </article>
      <p v-if="!(store.stats?.recentSessions || []).length" class="muted">还没有学习记录。</p>
    </section>
  </main>
</template>

<script setup lang="ts">
import { useChildStore } from '../stores/childStore'
import { formatDuration } from '../../shared/utils/datetime'

const store = useChildStore()
</script>

<style scoped>
.panel { padding: 20px; margin-bottom: 16px; }
.grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
.grid div, .subject-row, .record {
  background: var(--paper);
  border-radius: 16px;
  padding: 12px;
}
.grid span { display: block; color: var(--ink-soft); }
.subject-row, .record { display: flex; justify-content: space-between; margin-top: 8px; }
@media (max-width: 800px) {
  .grid { grid-template-columns: repeat(2, 1fr); }
}
</style>
