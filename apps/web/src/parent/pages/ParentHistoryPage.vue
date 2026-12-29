<template>
  <main class="page">
    <section class="card panel">
      <h1>历史作业</h1>
      <p>选择日期后可查看或继续编辑。历史日期的修改不会删除孩子设备上已经产生的学习记录。</p>
      <label class="field">选择日期<input type="date" :value="store.date" @change="onDate" /></label>
      <p>当前日期：{{ store.date }}，共 {{ store.sortedItems.length }} 项任务。</p>
      <router-link class="btn" to="/parent/assignments">打开编辑器</router-link>
    </section>
  </main>
</template>

<script setup lang="ts">
import { useParentStore } from '../stores/parentStore'
const store = useParentStore()
function onDate(event: Event) {
  store.loadDate((event.target as HTMLInputElement).value)
}
</script>

<style scoped>
.panel { padding: 24px; display: grid; gap: 12px; }
</style>
