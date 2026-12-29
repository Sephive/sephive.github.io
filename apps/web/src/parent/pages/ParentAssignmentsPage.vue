<template>
  <main class="page">
    <section class="card panel">
      <div class="row space">
        <h1>每日作业编辑</h1>
        <input type="date" :value="store.date" @change="onDate" />
      </div>
      <p class="muted">默认按语文、数学、英语、阅读、其他分组。每个学科可以添加多项任务，每项任务单独设置预计分钟和积分。</p>
      <p class="muted">当前来源：{{ sourceLabel }}。编辑结果先保存在本机草稿，下载 JSON 后再用 Git 发布。</p>
      <div class="row">
        <button class="btn secondary" @click="store.copyYesterday()">复制上一天作业</button>
        <router-link class="btn amber" to="/parent/publish">去导出 JSON</router-link>
      </div>
      <p v-if="store.notice" class="banner ok">{{ store.notice }}</p>
      <p v-if="store.error" class="banner error">{{ store.error }}</p>
    </section>

    <section v-for="group in store.subjectGroups" :key="group.subject.id" class="card subject-panel">
      <div class="row space">
        <h2>{{ group.subject.icon }} {{ group.subject.name }}</h2>
        <button class="btn" @click="store.addTask(group.subject.id)">添加{{ group.subject.name }}任务</button>
      </div>
      <p v-if="group.tasks.length === 0" class="muted">这个学科今天还没有任务。</p>
      <article v-for="item in group.tasks" :key="item.id" class="editor">
        <div class="row space">
          <strong>{{ item.id }}</strong>
          <div class="row">
            <button class="btn ghost" @click="store.moveTask(item.id, -1)">上移</button>
            <button class="btn ghost" @click="store.moveTask(item.id, 1)">下移</button>
            <button class="btn coral" @click="store.removeTask(item.id)">删除</button>
          </div>
        </div>
        <label class="field">任务名称<input :value="item.title" @input="patch(item.id, 'title', $event)" /></label>
        <label class="field">学科
          <select :value="item.subject" @change="patch(item.id, 'subject', $event)">
            <option v-for="subject in enabledSubjects" :key="subject.id" :value="subject.id">{{ subject.name }}</option>
          </select>
        </label>
        <label class="field">任务说明<textarea :value="item.description" @input="patch(item.id, 'description', $event)" /></label>
        <div class="grid">
          <label class="field">预计分钟<input type="number" min="1" :value="item.estimated_minutes" @input="patchNumber(item.id, 'estimated_minutes', $event)" /></label>
          <label class="field">积分奖励<input type="number" min="0" :value="item.points ?? 0" @input="patchNumber(item.id, 'points', $event)" /></label>
          <label class="field">任务类型
            <select :value="item.priority" @change="patch(item.id, 'priority', $event)">
              <option value="normal">普通任务</option>
              <option value="high">重点任务</option>
            </select>
          </label>
        </div>
        <label class="row visibility">
          <input type="checkbox" :checked="item.enabled" @change="patchBool(item.id, $event)" />
          显示给孩子
        </label>
        <p v-if="!item.enabled" class="banner">这项作业已隐藏。孩子端不会看到它，重新勾选后才会出现。</p>
      </article>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useParentStore } from '../stores/parentStore'
import type { AssignmentItem } from '../../shared/types/models'

const store = useParentStore()
const enabledSubjects = computed(() => store.subjects.items.filter((item) => item.enabled))
const sourceLabel = computed(() => ({ draft: '本地草稿', remote: '已发布 JSON', empty: '空白新作业' }[store.source]))

function onDate(event: Event) {
  store.loadDate((event.target as HTMLInputElement).value)
}

function patch(id: string, key: keyof AssignmentItem, event: Event) {
  store.updateTask(id, { [key]: (event.target as HTMLInputElement).value } as Partial<AssignmentItem>)
}

function patchNumber(id: string, key: 'estimated_minutes' | 'points', event: Event) {
  store.updateTask(id, { [key]: Number((event.target as HTMLInputElement).value) })
}

function patchBool(id: string, event: Event) {
  store.updateTask(id, { enabled: (event.target as HTMLInputElement).checked })
}
</script>

<style scoped>
.panel, .subject-panel, .editor { padding: 20px; display: grid; gap: 12px; }
.subject-panel { margin-top: 16px; }
.editor { background: #fff7ea; border: 3px solid var(--line); border-radius: 20px; }
.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
h2 { margin: 0; }
@media (max-width: 800px) {
  .grid { grid-template-columns: 1fr; }
}
</style>
