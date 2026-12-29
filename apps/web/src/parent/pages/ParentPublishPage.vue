<template>
  <main class="page">
    <section class="card panel">
      <h1>JSON 生成与发布</h1>
      <p>家长端不会直接写入 GitHub，也不会请求任何 Token。请下载文件后，在电脑上用 Git 提交。</p>
      <p>建议文件名：<strong>{{ filename }}</strong>，保存到 <code>data/assignments/</code>。</p>
      <div class="row">
        <button class="btn" @click="validate">校验 JSON</button>
        <button class="btn amber" @click="downloadAssignment">下载作业 JSON</button>
        <button class="btn secondary" @click="copyCommands">复制 Git 命令</button>
      </div>
      <p v-if="message" class="banner" :class="failed ? 'error' : 'ok'">{{ message }}</p>
      <pre>{{ preview }}</pre>
    </section>
    <section class="card panel">
      <h2>Git 发布操作说明</h2>
      <pre>{{ commands }}</pre>
      <p>把下载的作业文件放到 <code>data/assignments/{{ filename }}</code>。如同时修改了积分规则或奖励，也请一并放入 <code>data/config/</code>。</p>
      <p>推送后请等 GitHub Actions 部署完成。部署完成后，孩子端刷新或重新打开页面，就会立刻读到最新作业。</p>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useParentStore } from '../stores/parentStore'
import { copyText, downloadJson, GIT_PUBLISH_COMMANDS } from '../../shared/utils/download'

const store = useParentStore()
const message = ref('')
const failed = ref(false)
const commands = GIT_PUBLISH_COMMANDS
const filename = computed(() => `${store.date}.json`)
const preview = computed(() => {
  try {
    return JSON.stringify(store.assignmentJson(), null, 2)
  } catch (err) {
    return err instanceof Error ? err.message : '无法生成预览'
  }
})

function validate() {
  try {
    store.assignmentJson()
    failed.value = false
    message.value = 'JSON 格式校验通过'
  } catch (err) {
    failed.value = true
    message.value = err instanceof Error ? err.message : 'JSON 校验失败'
  }
}

function downloadAssignment() {
  try {
    const data = store.assignmentJson()
    downloadJson(filename.value, data)
    failed.value = false
    message.value = `已下载 ${filename.value}`
  } catch (err) {
    failed.value = true
    message.value = err instanceof Error ? err.message : '下载失败'
  }
}

async function copyCommands() {
  try {
    await copyText(commands)
    failed.value = false
    message.value = 'Git 命令已复制'
  } catch (err) {
    failed.value = true
    message.value = err instanceof Error ? err.message : '复制失败，请手动复制下方命令'
  }
}
</script>

<style scoped>
.panel { padding: 24px; display: grid; gap: 12px; margin-bottom: 16px; }
pre { overflow: auto; background: #17382b; color: #f7f1e6; padding: 16px; border-radius: 16px; }
</style>
