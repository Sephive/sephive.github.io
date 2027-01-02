<template>
  <main class="page">
    <section class="card panel">
      <h1>积分规则配置</h1>
      <p class="hint">保存后直接更新 data/config/points-rules.json，孩子端刷新后即可看到。</p>
      <p v-if="store.notice" class="banner ok">{{ store.notice }}</p>
      <p v-if="store.error" class="banner error">{{ store.error }}</p>
      <label class="field">普通任务完成积分<input v-model.number="store.rules.normal_task_points" type="number" min="0" /></label>
      <label class="field">重点任务完成积分<input v-model.number="store.rules.priority_task_points" type="number" min="0" /></label>
      <label class="field">当日全部任务完成奖励<input v-model.number="store.rules.daily_all_complete_points" type="number" min="0" /></label>
      <label class="field">连续专注奖励积分<input v-model.number="store.rules.focus_reward_points" type="number" min="0" /></label>
      <label class="field">专注时间阈值（分钟）<input v-model.number="store.rules.focus_minutes" type="number" min="1" /></label>
      <div class="row">
        <button class="btn" :disabled="saving" @click="save">{{ saving ? '保存中…' : '保存积分规则' }}</button>
      </div>
      <pre>{{ preview }}</pre>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useParentStore } from '../stores/parentStore'
import { saveConfigToLocalData, saveNotice } from '../../shared/services/localAssignmentSave'
import { validatePointsRules } from '../../shared/utils/validate'

const store = useParentStore()
const saving = ref(false)
const preview = computed(() => JSON.stringify(validatePointsRules(store.rules), null, 2))

async function save() {
  saving.value = true
  store.notice = ''
  store.error = ''
  try {
    store.rememberRulesDraft()
    const data = validatePointsRules(store.rules)
    const result = await saveConfigToLocalData('points-rules', data)
    store.markRulesSaved(data)
    store.notice = saveNotice(result)
  } catch (err) {
    store.error = err instanceof Error ? err.message : '保存积分规则失败'
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.panel { padding: 24px; display: grid; gap: 12px; }
.hint { margin: 0; color: var(--ink-soft); }
pre { overflow: auto; background: #17382b; color: #f7f1e6; padding: 16px; border-radius: 16px; }
</style>
