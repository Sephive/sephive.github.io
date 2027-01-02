<template>
  <main class="page">
    <section class="card panel">
      <h1>学科配置</h1>
      <p class="hint">保存后直接更新 data/subjects.json，孩子端刷新后即可看到。</p>
      <p v-if="store.notice" class="banner ok">{{ store.notice }}</p>
      <p v-if="store.error" class="banner error">{{ store.error }}</p>
      <article v-for="item in store.subjects.items" :key="item.id" class="row subject">
        <input v-model="item.icon" maxlength="4" />
        <input v-model="item.name" />
        <input v-model.number="item.sort_order" type="number" />
        <label class="row"><input v-model="item.enabled" type="checkbox" /> 启用</label>
      </article>
      <div class="row">
        <button class="btn" :disabled="saving" @click="save">{{ saving ? '保存中…' : '保存学科' }}</button>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useParentStore } from '../stores/parentStore'
import { saveConfigToLocalData, saveNotice } from '../../shared/services/localAssignmentSave'
import { validateSubjects } from '../../shared/utils/validate'

const store = useParentStore()
const saving = ref(false)

async function save() {
  saving.value = true
  store.notice = ''
  store.error = ''
  try {
    store.rememberSubjectsDraft()
    const data = validateSubjects(store.subjects)
    const result = await saveConfigToLocalData('subjects', data)
    store.markSubjectsSaved(data)
    store.notice = saveNotice(result)
  } catch (err) {
    store.error = err instanceof Error ? err.message : '保存学科失败'
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.panel { padding: 24px; display: grid; gap: 12px; }
.hint { margin: 0; color: var(--ink-soft); }
.subject input { min-height: 44px; border-radius: 12px; border: 1px solid var(--line); padding: 8px; }
.subject input:first-child { width: 64px; }
</style>
