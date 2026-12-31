<template>
  <Teleport to="body">
    <div class="overlay" @click.self="close" @keydown.esc="close">
      <form ref="dialog" class="card dialog" role="dialog" aria-modal="true" aria-labelledby="custom-task-title" tabindex="-1" novalidate @submit.prevent="save">
        <div>
          <h2 id="custom-task-title">{{ task ? '修改临时作业' : '添加临时作业' }}</h2>
          <p class="muted hint">只加到今天的作业里，保存在这台设备上。</p>
        </div>

        <label class="field">
          作业内容
          <input v-model="form.title" :maxlength="MAX_CUSTOM_TASK_TITLE" placeholder="例如：订正数学错题" />
        </label>

        <div class="field" role="group" aria-label="学科">
          <span>学科</span>
          <div class="options">
            <button
              v-for="subject in subjects"
              :key="subject.id"
              type="button"
              class="option"
              :class="{ active: form.subject === subject.id }"
              :aria-pressed="form.subject === subject.id"
              @click="form.subject = subject.id"
            >
              {{ subject.icon }} {{ subject.name }}
            </button>
          </div>
        </div>

        <div class="field">
          <label for="custom-task-minutes">预计时长（分钟）</label>
          <div class="options">
            <button
              v-for="value in CUSTOM_TASK_MINUTES"
              :key="value"
              type="button"
              class="option"
              :class="{ active: form.estimated_minutes === value }"
              :aria-pressed="form.estimated_minutes === value"
              @click="form.estimated_minutes = value"
            >
              {{ value }}
            </button>
            <input id="custom-task-minutes" v-model.number="form.estimated_minutes" type="number" inputmode="numeric" min="1" :max="MAX_CUSTOM_TASK_MINUTES" step="1" />
          </div>
        </div>

        <div class="field" role="group" aria-label="完成后获得积分">
          <span>完成后获得积分</span>
          <div class="options">
            <button
              v-for="value in CUSTOM_TASK_POINTS"
              :key="value"
              type="button"
              class="option"
              :class="{ active: form.points === value }"
              :aria-pressed="form.points === value"
              @click="form.points = value"
            >
              {{ value }}
            </button>
          </div>
        </div>

        <label class="field">
          备注（可选）
          <input v-model="form.description" :maxlength="MAX_CUSTOM_TASK_NOTE" placeholder="例如：练习册第 20 页" />
        </label>

        <p v-if="error" class="banner error" role="alert">{{ error }}</p>

        <div class="actions">
          <button class="btn ghost" type="button" @click="close">取消</button>
          <button class="btn" type="submit" :disabled="saving">{{ task ? '保存' : '添加' }}</button>
        </div>
      </form>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useChildStore } from '../stores/childStore'
import {
  CUSTOM_TASK_MINUTES,
  CUSTOM_TASK_POINTS,
  MAX_CUSTOM_TASK_MINUTES,
  MAX_CUSTOM_TASK_NOTE,
  MAX_CUSTOM_TASK_TITLE,
} from '../../shared/services/customTaskService'
import type { AssignmentItem } from '../../shared/types/models'

const props = defineProps<{ task?: AssignmentItem }>()
const emit = defineEmits<{ close: [] }>()

const store = useChildStore()
const dialog = ref<HTMLFormElement | null>(null)
const saving = ref(false)
const error = ref('')
const subjects = computed(() =>
  store.subjects.items
    .filter((item) => item.enabled || item.id === props.task?.subject)
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order),
)
const form = reactive({
  title: props.task?.title || '',
  subject: props.task?.subject || subjects.value[0]?.id || 'other',
  description: props.task?.description || '',
  estimated_minutes: (props.task?.estimated_minutes || 15) as number | '',
  points: props.task?.points ?? 5,
})

function close() {
  if (!saving.value) emit('close')
}

async function save() {
  if (saving.value) return
  saving.value = true
  error.value = ''
  try {
    await store.saveCustomTask({ ...form, estimated_minutes: Number(form.estimated_minutes) }, props.task?.id)
    emit('close')
  } catch (err) {
    error.value = err instanceof Error ? err.message : '保存失败'
  } finally {
    saving.value = false
  }
}

onMounted(() => dialog.value?.focus())
</script>

<style scoped>
h2, p { margin: 0; }
.hint { margin-top: 4px; font-size: 14px; }
.overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(58, 42, 34, 0.45);
}
.dialog {
  width: min(500px, 100%);
  max-height: calc(100dvh - 32px);
  overflow: auto;
  padding: 22px;
  display: grid;
  gap: 14px;
  outline: none;
}
.field input { min-height: 46px; }
.options { display: flex; flex-wrap: wrap; gap: 8px; }
.option {
  min-width: 50px;
  min-height: 44px;
  padding: 0 12px;
  border: 2px solid var(--line);
  border-radius: 14px;
  background: #fff;
  font-weight: 800;
}
.option.active { background: var(--amber); }
.options input { flex: 1 1 70px; width: 70px; min-height: 44px; border-width: 2px; }
.actions { display: grid; grid-template-columns: 1fr 1.4fr; gap: 10px; }
.actions .btn { box-shadow: none; }
@media (max-width: 480px) {
  .dialog { padding: 16px; gap: 12px; }
  .option { min-width: 44px; padding: 0 10px; }
}
</style>
