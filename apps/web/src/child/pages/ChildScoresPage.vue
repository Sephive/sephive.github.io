<template>
  <main class="page">
    <section class="card panel">
      <div class="row space">
        <div>
          <h1>考试成绩</h1>
          <p class="muted">成绩只保存在这台设备里，方便回看每次考试的变化。</p>
        </div>
        <button class="btn" @click="openCreate">记下成绩</button>
      </div>
      <div class="stats">
        <div><span>考试次数</span><strong>{{ stats.count }}</strong></div>
        <div><span>平均得分率</span><strong>{{ stats.count ? `${stats.averagePercent}%` : '--' }}</strong></div>
        <div><span>最好成绩</span><strong>{{ stats.count ? `${stats.bestPercent}%` : '--' }}</strong></div>
        <div><span>最近一次</span><strong>{{ latestText }}</strong></div>
      </div>
    </section>

    <section v-if="editing" class="card panel form">
      <h2>{{ form.id ? '修改成绩' : '记下这次考试' }}</h2>
      <label class="field">考试日期<input v-model="form.exam_date" type="date" /></label>
      <label class="field">学科
        <select v-model="form.subject">
          <option v-for="subject in subjects" :key="subject.id" :value="subject.id">{{ subject.icon }} {{ subject.name }}</option>
        </select>
      </label>
      <label class="field">考试名称<input v-model="form.title" maxlength="20" placeholder="例如：期中考试、第三单元测验" /></label>
      <div class="grid">
        <label class="field">得分<input v-model.number="form.score" type="number" min="0" step="0.5" /></label>
        <label class="field">满分<input v-model.number="form.full_score" type="number" min="1" step="0.5" /></label>
      </div>
      <label class="field">备注<textarea v-model="form.note" maxlength="80" placeholder="可选，比如错题比较多的题型" /></label>
      <p v-if="formError" class="banner error">{{ formError }}</p>
      <div class="row">
        <button class="btn" @click="save">保存</button>
        <button class="btn ghost" @click="editing = false">取消</button>
      </div>
    </section>

    <section class="card panel">
      <div class="row space">
        <h2>成绩趋势</h2>
        <select v-model="trendSubject">
          <option value="all">全部学科</option>
          <option v-for="subject in subjects" :key="subject.id" :value="subject.id">{{ subject.name }}</option>
        </select>
      </div>
      <ScoreLineChart :points="trendPoints" label="考试得分率趋势" />
    </section>

    <section class="card panel">
      <h2>学科对比</h2>
      <p class="muted">柱子表示各学科最近一次得分率，下方是该学科平均分。</p>
      <ScoreBarChart :bars="subjectBars" :names="subjectNames" />
    </section>

    <section class="card panel">
      <h2>成绩记录</h2>
      <article v-for="item in scores" :key="item.id" class="record">
        <div>
          <strong>{{ item.exam_date }} · {{ subjectLabel(item.subject) }} · {{ item.title }}</strong>
          <p class="muted">{{ item.score }} / {{ item.full_score }} · 得分率 {{ scorePercent(item.score, item.full_score) }}%</p>
          <p v-if="item.note" class="muted">{{ item.note }}</p>
        </div>
        <div class="row">
          <button class="btn ghost" @click="openEdit(item)">修改</button>
          <button class="btn coral" @click="remove(item)">删除</button>
        </div>
      </article>
      <p v-if="!scores.length" class="muted">还没有成绩。点右上角“记下成绩”，就能开始画图。</p>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useChildStore } from '../stores/childStore'
import { todayDate } from '../../shared/utils/datetime'
import {
  buildSubjectBars,
  buildTrendPoints,
  deleteExamScore,
  listExamScores,
  saveExamScore,
  scorePercent,
  summarizeExamScores,
} from '../../shared/services/examScoreService'
import type { ExamScore } from '../../shared/types/models'
import ScoreLineChart from '../components/ScoreLineChart.vue'
import ScoreBarChart from '../components/ScoreBarChart.vue'

const store = useChildStore()
const scores = ref<ExamScore[]>([])
const trendSubject = ref('all')
const editing = ref(false)
const formError = ref('')
const form = reactive({
  id: '',
  exam_date: todayDate(),
  subject: 'chinese',
  title: '',
  score: 90,
  full_score: 100,
  note: '',
})

const subjects = computed(() => store.subjects.items.filter((item) => item.enabled))
const subjectNames = computed(() => Object.fromEntries(store.subjects.items.map((item) => [item.id, `${item.icon} ${item.name}`])))
const stats = computed(() => summarizeExamScores(scores.value))
const trendPoints = computed(() => buildTrendPoints(scores.value, trendSubject.value))
const subjectBars = computed(() => buildSubjectBars(scores.value, subjects.value.map((item) => item.id)))
const latestText = computed(() => {
  const latest = stats.value.latest
  if (!latest) return '--'
  return `${scorePercent(latest.score, latest.full_score)}%`
})

function subjectLabel(id: string) {
  return store.subjectName(id)
}

async function reload() {
  scores.value = await listExamScores()
}

function resetForm() {
  form.id = ''
  form.exam_date = todayDate()
  form.subject = subjects.value[0]?.id || 'chinese'
  form.title = ''
  form.score = 90
  form.full_score = 100
  form.note = ''
  formError.value = ''
}

function openCreate() {
  resetForm()
  editing.value = true
}

function openEdit(item: ExamScore) {
  form.id = item.id
  form.exam_date = item.exam_date
  form.subject = item.subject
  form.title = item.title
  form.score = item.score
  form.full_score = item.full_score
  form.note = item.note
  formError.value = ''
  editing.value = true
}

async function save() {
  formError.value = ''
  try {
    await saveExamScore({
      exam_date: form.exam_date,
      subject: form.subject,
      title: form.title,
      score: Number(form.score),
      full_score: Number(form.full_score),
      note: form.note,
    }, form.id || undefined)
    editing.value = false
    await reload()
  } catch (err) {
    formError.value = err instanceof Error ? err.message : '成绩保存失败'
  }
}

async function remove(item: ExamScore) {
  const ok = window.confirm(`确定删除 ${item.exam_date} 的“${item.title}”吗？`)
  if (!ok) return
  await deleteExamScore(item.id)
  await reload()
}

onMounted(async () => {
  if (!store.ready) await store.init()
  await reload()
})
</script>

<style scoped>
.panel { padding: 20px; margin-bottom: 16px; display: grid; gap: 14px; }
h1, h2 { margin: 0; }
.stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}
.stats div, .record {
  background: var(--paper);
  border-radius: 16px;
  padding: 12px;
}
.stats span { display: block; color: var(--ink-soft); }
.stats strong { display: block; margin-top: 6px; font-size: 24px; }
.record {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
}
.record p { margin: 6px 0 0; }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
select {
  min-height: 44px;
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 8px 12px;
  background: white;
}
@media (max-width: 800px) {
  .stats, .grid { grid-template-columns: 1fr 1fr; }
  .record { flex-direction: column; align-items: stretch; }
}
</style>
