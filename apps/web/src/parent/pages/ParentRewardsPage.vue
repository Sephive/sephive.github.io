<template>
  <main class="page">
    <section class="card panel">
      <div class="row space">
        <h1>奖励配置</h1>
        <button class="btn" @click="store.addReward()">新增奖励</button>
      </div>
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
        <button class="btn" @click="store.saveRewards()">保存草稿</button>
        <button class="btn amber" @click="download">下载 rewards.json</button>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { useParentStore } from '../stores/parentStore'
import { downloadJson } from '../../shared/utils/download'
import { validateRewards } from '../../shared/utils/validate'

const store = useParentStore()
function download() {
  store.saveRewards()
  downloadJson('rewards.json', validateRewards(store.rewards))
}
</script>

<style scoped>
.panel, .reward { display: grid; gap: 10px; }
.panel { padding: 24px; }
.reward { padding: 16px; background: var(--paper); border-radius: 16px; }
.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
</style>
