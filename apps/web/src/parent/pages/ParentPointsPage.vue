<template>
  <main class="page">
    <section class="card panel">
      <h1>积分规则配置</h1>
      <label class="field">普通任务完成积分<input v-model.number="store.rules.normal_task_points" type="number" min="0" /></label>
      <label class="field">重点任务完成积分<input v-model.number="store.rules.priority_task_points" type="number" min="0" /></label>
      <label class="field">当日全部任务完成奖励<input v-model.number="store.rules.daily_all_complete_points" type="number" min="0" /></label>
      <label class="field">连续专注奖励积分<input v-model.number="store.rules.focus_reward_points" type="number" min="0" /></label>
      <label class="field">专注时间阈值（分钟）<input v-model.number="store.rules.focus_minutes" type="number" min="1" /></label>
      <div class="row">
        <button class="btn" @click="store.saveRules()">保存草稿</button>
        <button class="btn amber" @click="download">下载 points-rules.json</button>
      </div>
      <pre>{{ preview }}</pre>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useParentStore } from '../stores/parentStore'
import { downloadJson } from '../../shared/utils/download'
import { validatePointsRules } from '../../shared/utils/validate'

const store = useParentStore()
const preview = computed(() => JSON.stringify(validatePointsRules(store.rules), null, 2))
function download() {
  store.saveRules()
  downloadJson('points-rules.json', validatePointsRules(store.rules))
}
</script>

<style scoped>
.panel { padding: 24px; display: grid; gap: 12px; }
pre { overflow: auto; background: #17382b; color: #f7f1e6; padding: 16px; border-radius: 16px; }
</style>
