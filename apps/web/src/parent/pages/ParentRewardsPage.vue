<template>
  <main class="page">
    <section class="card panel">
      <div class="row space">
        <h1>奖励配置</h1>
        <button class="btn" @click="store.addReward()">新增奖励</button>
      </div>
      <p class="hint">保存后直接更新 data/config/rewards.json，孩子端刷新后即可看到。</p>
      <p v-if="store.notice" class="banner ok">{{ store.notice }}</p>
      <p v-if="store.error" class="banner error">{{ store.error }}</p>
      <article v-for="item in store.rewards.items" :key="item.id" class="reward">
        <label class="field">名称<input v-model="item.name" /></label>
        <label class="field">说明<textarea v-model="item.description" /></label>
        <div class="grid">
          <label class="field">所需积分<input v-model.number="item.points" type="number" min="0" /></label>
          <label class="field">分类<input v-model="item.category" /></label>
          <label class="field">排序<input v-model.number="item.sort_order" type="number" /></label>
        </div>
        <label class="row"><input v-model="item.enabled" type="checkbox" /> 启用</label>
      </article>
      <div class="row">
        <button class="btn" :disabled="saving" @click="save">{{ saving ? '保存中…' : '保存奖励' }}</button>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useParentStore } from '../stores/parentStore'
import { saveConfigToLocalData, saveNotice } from '../../shared/services/localAssignmentSave'
import { validateRewards } from '../../shared/utils/validate'

const store = useParentStore()
const saving = ref(false)

async function save() {
  saving.value = true
  store.notice = ''
  store.error = ''
  try {
    store.rememberRewardsDraft()
    const data = validateRewards(store.rewards)
    const result = await saveConfigToLocalData('rewards', data)
    store.markRewardsSaved(data)
    store.notice = saveNotice(result)
  } catch (err) {
    store.error = err instanceof Error ? err.message : '保存奖励失败'
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.panel, .reward { display: grid; gap: 10px; }
.panel { padding: 24px; }
.hint { margin: 0; color: var(--ink-soft); }
.reward { padding: 16px; background: var(--paper); border-radius: 16px; }
.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
</style>
