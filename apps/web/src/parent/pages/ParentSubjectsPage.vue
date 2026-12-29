<template>
  <main class="page">
    <section class="card panel">
      <h1>学科配置</h1>
      <article v-for="item in store.subjects.items" :key="item.id" class="row subject">
        <input v-model="item.icon" maxlength="4" />
        <input v-model="item.name" />
        <input v-model.number="item.sort_order" type="number" />
        <label class="row"><input v-model="item.enabled" type="checkbox" /> 启用</label>
      </article>
      <div class="row">
        <button class="btn" @click="save">保存到本地草稿</button>
        <button class="btn amber" @click="download">下载 subjects.json</button>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { useParentStore } from '../stores/parentStore'
import { downloadJson } from '../../shared/utils/download'
import { validateSubjects } from '../../shared/utils/validate'

const store = useParentStore()
function save() {
  store.saveSubjects()
}
function download() {
  store.saveSubjects()
  downloadJson('subjects.json', validateSubjects(store.subjects))
}
</script>

<style scoped>
.panel { padding: 24px; display: grid; gap: 12px; }
.subject input { min-height: 44px; border-radius: 12px; border: 1px solid var(--line); padding: 8px; }
.subject input:first-child { width: 64px; }
</style>
