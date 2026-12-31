<template>
  <main class="page">
    <section class="card panel summary">
      <div class="summary-head">
        <div>
          <h1>今日学习小结</h1>
          <p>读取这台设备上孩子端留下的本地记录。换手机或清空浏览器后，这里不会自动出现进度。</p>
        </div>
        <button class="btn secondary" :disabled="loading" @click="loadSummary">{{ loading ? '刷新中…' : '刷新小结' }}</button>
      </div>

      <p v-if="error" class="banner error">{{ error }}</p>
      <p v-else-if="loading && !summary" class="muted">正在读取本机学习记录…</p>
      <template v-else-if="summary">
        <p class="who">{{ summary.nickname }} · {{ displayDate }}</p>
        <div class="stats">
          <div><span>已完成</span><strong>{{ summary.completedCount }}/{{ summary.totalTasks }}</strong></div>
          <div><span>今日用时</span><strong>{{ formatDuration(summary.todaySeconds) }}</strong></div>
          <div><span>今日积分</span><strong>{{ summary.todayEarned }}</strong></div>
          <div><span>剩余预计</span><strong>{{ summary.remainingMinutes }} 分</strong></div>
        </div>

        <p v-if="summary.todayPenalized > 0" class="banner error">今天另有惩罚扣分 {{ summary.todayPenalized }} 分，明细可在孩子端「奖惩」查看。</p>
        <p v-if="!summary.hasLocalData && !summary.totalTasks" class="banner">这台设备上还没有今天的作业缓存。孩子先打开孩子端刷新一次，这里就会显示。</p>
        <p v-else-if="summary.totalTasks === 0" class="banner">今天还没有发布作业。</p>
        <p v-else-if="summary.completedCount === summary.totalTasks" class="banner ok">今天的作业在这台设备上都完成了。</p>

        <div v-if="summary.items.length" class="list">
          <article v-for="item in summary.items" :key="item.id" class="item" :class="{ done: item.status === 'completed' }">
            <div>
              <strong>{{ item.title }}</strong>
              <p>
                {{ subjectLabel(item.subject) }}
                · 预计 {{ item.estimated_minutes }} 分
                · {{ item.points }} 积分
                <span v-if="item.priority === 'high'"> · 重点</span>
                <span v-if="item.custom"> · 临时添加</span>
              </p>
            </div>
            <div class="item-side">
              <span class="status">{{ statusText(item.status) }}</span>
              <span v-if="item.status === 'completed'" class="used">用时 {{ formatDuration(item.duration_seconds) }}</span>
              <span v-if="item.points_awarded" class="pts">+{{ item.points_awarded }}</span>
            </div>
          </article>
        </div>
      </template>
    </section>

    <section class="card panel">
      <h2>家长工作台</h2>
      <p>编辑作业、规则和奖励，并导出 JSON。发布到网上仍需 Git 提交。</p>
      <div class="grid">
        <router-link class="tile" to="/parent/assignments">今日作业管理</router-link>
        <router-link class="tile" to="/parent/history">历史作业</router-link>
        <router-link class="tile" to="/parent/subjects">学科配置</router-link>
        <router-link class="tile" to="/parent/points">积分规则配置</router-link>
        <router-link class="tile" to="/parent/rewards">奖励配置</router-link>
        <router-link class="tile" to="/parent/publish">JSON 导出与 Git 发布</router-link>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useParentStore } from '../stores/parentStore'
import { formatDisplayDate, formatDuration, todayDate } from '../../shared/utils/datetime'
import { getLocalTodaySummary, type LocalTodaySummary } from '../../shared/services/todaySummaryService'
import { statusLabel } from '../../shared/services/learningService'
import type { TaskStatus } from '../../shared/types/models'

const store = useParentStore()
const summary = ref<LocalTodaySummary | null>(null)
const loading = ref(false)
const error = ref('')
const displayDate = computed(() => formatDisplayDate(summary.value?.date || todayDate()))

function subjectLabel(id: string) {
  const subject = store.subjects.items.find((item) => item.id === id)
  return subject ? `${subject.icon} ${subject.name}` : id
}

function statusText(status: TaskStatus) {
  return statusLabel(status)
}

async function loadSummary() {
  loading.value = true
  error.value = ''
  try {
    summary.value = await getLocalTodaySummary(todayDate())
  } catch (err) {
    error.value = err instanceof Error ? err.message : '读取本机学习小结失败'
  } finally {
    loading.value = false
  }
}

function onVisible() {
  if (document.visibilityState === 'visible') void loadSummary()
}

onMounted(() => {
  void loadSummary()
  document.addEventListener('visibilitychange', onVisible)
  window.addEventListener('focus', onVisible)
})

onUnmounted(() => {
  document.removeEventListener('visibilitychange', onVisible)
  window.removeEventListener('focus', onVisible)
})
</script>

<style scoped>
.panel { padding: 24px; display: grid; gap: 12px; margin-bottom: 16px; }
.summary-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: start;
  flex-wrap: wrap;
}
.summary-head h1, .panel h2 { margin: 0; }
.summary-head p, .panel > p { margin: 0; color: var(--ink-soft); }
.who { margin: 0; font-weight: 800; }
.stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}
.stats div {
  background: #fff7ea;
  border: 2px solid var(--line);
  border-radius: 16px;
  padding: 12px;
}
.stats span { display: block; color: var(--ink-soft); font-size: 13px; font-weight: 700; }
.stats strong { display: block; margin-top: 6px; font-size: 24px; }
.list { display: grid; gap: 8px; }
.item {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  padding: 12px 14px;
  border: 2px solid var(--line);
  border-radius: 16px;
  background: #fffdf8;
}
.item.done { background: #eef8ef; }
.item strong { font-size: 16px; }
.item p { margin: 4px 0 0; color: var(--ink-soft); font-size: 13px; }
.item-side {
  display: grid;
  gap: 4px;
  justify-items: end;
  text-align: right;
  font-weight: 800;
  font-size: 13px;
}
.status { color: var(--ink-soft); }
.used { color: var(--forest-deep); }
.pts { color: #c56a0d; }
.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 6px; }
.tile {
  min-height: 110px;
  border-radius: 20px;
  background: var(--paper);
  display: grid;
  place-items: center;
  font-weight: 700;
  padding: 16px;
  text-align: center;
}
@media (max-width: 800px) {
  .stats { grid-template-columns: 1fr 1fr; }
  .grid { grid-template-columns: 1fr 1fr; }
  .item { align-items: start; flex-direction: column; }
  .item-side { justify-items: start; text-align: left; }
}
</style>
