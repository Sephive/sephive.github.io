<template>
  <main class="page entry-page">
    <section class="card toolbar">
      <div class="toolbar-main">
        <h1>作业录入</h1>
        <input type="date" :value="store.date" @change="onDate" />
        <button class="btn secondary" @click="store.copyYesterday()">复制昨天</button>
        <button class="btn" :disabled="saving" @click="saveAssignment">{{ saving ? '保存中…' : '保存作业' }}</button>
      </div>
      <p class="hint">当前来源：{{ sourceLabel }}。保存会直接更新 data/assignments/{{ store.date }}.json，孩子端刷新后即可看到。</p>
      <p v-if="store.notice" class="banner ok">{{ store.notice }}</p>
      <p v-if="store.error" class="banner error">{{ store.error }}</p>
      <p v-if="formError" class="banner error">{{ formError }}</p>
    </section>

    <section class="card form-card">
      <div class="title-row">
        <input v-model="form.title" maxlength="40" placeholder="作业名称，例如：口算、家庭作业" />
        <div class="chips">
          <button
            v-for="preset in presets"
            :key="preset.title"
            type="button"
            class="chip-btn"
            :class="{ on: form.title === preset.title }"
            @click="applyPreset(preset)"
          >
            {{ preset.title }}
          </button>
        </div>
      </div>

      <textarea v-model="form.description" maxlength="200" rows="2" placeholder="详细说明（选填），例如：第 3 页第 1-10 题" />

      <div class="block">
        <p class="block-title">类别</p>
        <div class="chips">
          <button
            v-for="subject in enabledSubjects"
            :key="subject.id"
            type="button"
            class="chip-btn"
            :class="{ on: form.subject === subject.id }"
            @click="form.subject = subject.id"
          >
            {{ subject.icon }} {{ subject.name }}
          </button>
        </div>
      </div>

      <div class="block">
        <p class="block-title">预计用时</p>
        <div class="chips">
          <button
            v-for="minutes in timeOptions"
            :key="minutes"
            type="button"
            class="chip-btn"
            :class="{ on: !customTime && form.estimated_minutes === minutes }"
            @click="pickTime(minutes)"
          >
            {{ minutes }}分
          </button>
          <label class="custom-field" :class="{ on: customTime }">
            自定义
            <input v-model.number="customMinutes" type="number" min="1" placeholder="分钟" @focus="customTime = true" @input="applyCustomTime" />
          </label>
        </div>
      </div>

      <div class="footer-row">
        <div class="block points-block">
          <p class="block-title">积分奖励</p>
          <div class="chips">
            <button
              v-for="points in pointOptions"
              :key="points"
              type="button"
              class="chip-btn"
              :class="{ on: !customPoints && form.points === points }"
              @click="pickPoints(points)"
            >
              {{ points }}
            </button>
            <label class="custom-field" :class="{ on: customPoints }">
              自定义
              <input v-model.number="customPointValue" type="number" min="0" placeholder="积分" @focus="customPoints = true" @input="applyCustomPoints" />
            </label>
          </div>
        </div>
        <div class="chips">
          <button type="button" class="chip-btn" :class="{ on: form.priority === 'normal' }" @click="setPriority('normal')">普通</button>
          <button type="button" class="chip-btn high" :class="{ on: form.priority === 'high' }" @click="setPriority('high')">重点</button>
        </div>
        <button class="btn confirm" @click="submit">{{ editingId ? '保存修改' : '确认添加' }}</button>
        <button v-if="editingId" class="btn ghost" @click="resetForm">取消</button>
      </div>
    </section>

    <section class="card list-card">
      <h2>已添加（{{ store.sortedItems.length }}）</h2>
      <p v-if="!store.sortedItems.length" class="muted">今天还没有作业，先在上面确认添加。</p>
      <article v-for="item in store.sortedItems" :key="item.id" class="added" :class="{ editing: editingId === item.id }">
        <div>
          <strong>{{ item.title }}</strong>
          <p class="meta">
            {{ subjectLabel(item.subject) }} · {{ item.estimated_minutes }}分 · {{ item.points ?? 0 }} 积分
            <span v-if="item.priority === 'high'"> · 重点</span>
          </p>
        </div>
        <div class="row actions">
          <button class="icon-btn" title="上移" @click="store.moveTask(item.id, -1)">↑</button>
          <button class="icon-btn" title="下移" @click="store.moveTask(item.id, 1)">↓</button>
          <button class="icon-btn" title="编辑" @click="editItem(item)">✎</button>
          <button class="icon-btn danger" title="删除" @click="store.removeTask(item.id)">×</button>
        </div>
      </article>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useParentStore } from '../stores/parentStore'
import type { AssignmentItem, TaskPriority } from '../../shared/types/models'
import { saveAssignmentToLocalData, saveNotice } from '../../shared/services/localAssignmentSave'

const store = useParentStore()
const enabledSubjects = computed(() => store.subjects.items.filter((item) => item.enabled))
const sourceLabel = computed(() => ({ draft: '未保存修改', remote: '已保存文件', empty: '空白新作业' }[store.source]))
const timeOptions = [5, 10, 15, 20, 30, 45]
const pointOptions = [5, 10]
const presets = [
  { title: '每日计算', subject: 'math', estimated_minutes: 10 },
  { title: '口算', subject: 'math', estimated_minutes: 15 },
  { title: '课内作业', subject: 'math', estimated_minutes: 20 },
  { title: '家庭作业', subject: 'chinese', estimated_minutes: 40 },
  { title: '语文预习', subject: 'chinese', estimated_minutes: 15 },
  { title: '新概念课外作业', subject: 'english', estimated_minutes: 20 },
  { title: '英语背诵', subject: 'english', estimated_minutes: 15 },
  { title: '阅读', subject: 'reading', estimated_minutes: 20 },
  { title: '日记', subject: 'other', estimated_minutes: 15 },
]

const editingId = ref('')
const formError = ref('')
const saving = ref(false)
const customTime = ref(false)
const customMinutes = ref<number | ''>('')
const customPoints = ref(false)
const customPointValue = ref<number | ''>('')
const form = reactive({
  title: '',
  description: '',
  subject: 'math',
  estimated_minutes: 15,
  points: 10,
  priority: 'normal' as TaskPriority,
})

function defaultPoints(priority: TaskPriority) {
  return priority === 'high' ? store.rules.priority_task_points : store.rules.normal_task_points
}

function syncPointPicker(points: number) {
  customPoints.value = !pointOptions.includes(points)
  customPointValue.value = customPoints.value ? points : ''
}

function resetForm() {
  editingId.value = ''
  formError.value = ''
  customTime.value = false
  customMinutes.value = ''
  form.title = ''
  form.description = ''
  form.subject = enabledSubjects.value[0]?.id || 'other'
  form.estimated_minutes = 15
  form.priority = 'normal'
  form.points = defaultPoints('normal')
  syncPointPicker(form.points)
}

function onDate(event: Event) {
  store.loadDate((event.target as HTMLInputElement).value)
  resetForm()
}

function applyPreset(preset: { title: string; subject: string; estimated_minutes: number }) {
  form.title = preset.title
  if (enabledSubjects.value.some((item) => item.id === preset.subject)) {
    form.subject = preset.subject
  }
  pickTime(preset.estimated_minutes)
}

function pickTime(minutes: number) {
  customTime.value = false
  customMinutes.value = ''
  form.estimated_minutes = minutes
}

function applyCustomTime() {
  customTime.value = true
  const value = Number(customMinutes.value)
  if (value > 0) form.estimated_minutes = value
}

function pickPoints(points: number) {
  customPoints.value = false
  customPointValue.value = ''
  form.points = points
}

function applyCustomPoints() {
  customPoints.value = true
  const value = Number(customPointValue.value)
  if (value >= 0) form.points = value
}

function setPriority(priority: TaskPriority) {
  form.priority = priority
  form.points = defaultPoints(priority)
  syncPointPicker(form.points)
}

function subjectLabel(id: string) {
  const subject = store.subjects.items.find((item) => item.id === id)
  return subject ? `${subject.icon} ${subject.name}` : id
}

function editItem(item: AssignmentItem) {
  editingId.value = item.id
  formError.value = ''
  form.title = item.title
  form.description = item.description
  form.subject = item.subject
  form.estimated_minutes = item.estimated_minutes
  form.points = item.points ?? defaultPoints(item.priority)
  form.priority = item.priority
  customTime.value = !timeOptions.includes(item.estimated_minutes)
  customMinutes.value = customTime.value ? item.estimated_minutes : ''
  syncPointPicker(form.points)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

async function saveAssignment() {
  formError.value = ''
  saving.value = true
  try {
    const assignment = store.assignmentJson()
    const result = await saveAssignmentToLocalData(assignment)
    store.markAssignmentSaved(assignment)
    store.notice = saveNotice(result)
    store.error = ''
  } catch (err) {
    store.notice = ''
    store.error = err instanceof Error ? err.message : '保存作业失败'
  } finally {
    saving.value = false
  }
}

function submit() {
  formError.value = ''
  const title = form.title.trim()
  if (!title) {
    formError.value = '请先填写作业名称'
    return
  }
  if (!form.estimated_minutes || form.estimated_minutes < 1) {
    formError.value = '预计用时至少 1 分钟'
    return
  }
  if (form.points < 0 || Number.isNaN(Number(form.points))) {
    formError.value = '积分奖励不能小于 0'
    return
  }
  const payload = {
    title,
    description: form.description.trim(),
    subject: form.subject,
    estimated_minutes: Number(form.estimated_minutes),
    points: Number(form.points) || 0,
    priority: form.priority,
    enabled: true,
  }
  if (editingId.value) {
    store.updateTask(editingId.value, payload)
    store.notice = `已保存：${title}`
  } else {
    store.addTask(payload)
    store.notice = `已添加：${title}`
  }
  resetForm()
}

resetForm()
</script>

<style scoped>
.entry-page {
  width: min(1120px, calc(100% - 24px));
  padding: 10px 0 20px;
  display: grid;
  gap: 8px;
}
.toolbar, .form-card, .list-card { padding: 10px 12px; display: grid; gap: 6px; }
.toolbar-main, .title-row, .footer-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
.toolbar-main h1, .list-card h2 { margin: 0; font-size: 22px; }
.toolbar-main input[type='date'],
.title-row input,
.form-card textarea,
.custom-field input {
  border: 2px solid var(--line);
  border-radius: 14px;
  background: #fff;
  padding: 6px 10px;
}
.toolbar-main .btn, .footer-row .btn { min-height: 38px; }
.title-row input { flex: 1 1 220px; min-height: 38px; }
.form-card textarea { width: 100%; min-height: 48px; resize: vertical; }
.hint { margin: 0; color: var(--ink-soft); font-size: 12px; }
.block { display: grid; gap: 4px; }
.block-title { margin: 0; font-weight: 800; font-size: 13px; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.chip-btn {
  min-height: 32px;
  padding: 0 11px;
  border-radius: 999px;
  border: 2px solid var(--line);
  background: #fff;
  font-weight: 700;
  font-size: 13px;
}
.chip-btn.on { background: #ffb703; }
.chip-btn.high.on { background: #ef5b4c; color: #fff; }
.custom-field {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  padding: 0 8px 0 10px;
  border: 2px solid var(--line);
  border-radius: 999px;
  background: #fff;
  font-size: 13px;
  font-weight: 700;
}
.custom-field.on { background: #fff3c4; }
.custom-field input { width: 68px; min-height: 24px; padding: 2px 6px; border-width: 1px; }
.footer-row { justify-content: space-between; align-items: end; }
.points-block { flex: 1 1 280px; }
.confirm { min-width: 132px; }
.added {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
  padding: 6px 10px;
  border: 2px solid var(--line);
  border-radius: 12px;
  background: #fff7ea;
}
.added.editing { background: #fff3c4; }
.added > div:first-child { min-width: 0; flex: 1; }
.added strong { font-size: 15px; }
.meta { margin: 1px 0 0; color: var(--ink-soft); font-size: 12px; }
.actions { flex-wrap: nowrap; gap: 6px; flex-shrink: 0; }
.icon-btn {
  min-width: 32px;
  min-height: 32px;
  border-radius: 10px;
  border: 2px solid var(--line);
  background: #fff;
  font-weight: 800;
}
.icon-btn.danger { background: #f8d7d0; }
@media (max-width: 720px) {
  .toolbar-main h1 { width: 100%; }
  .footer-row .confirm { width: 100%; }
  .form-card textarea { min-height: 42px; }
  .chip-btn, .custom-field { min-height: 30px; font-size: 12px; }
  .icon-btn { min-width: 28px; min-height: 28px; }
}
</style>
