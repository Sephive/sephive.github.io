<template>
  <main class="page">
    <section class="card panel">
      <h1>我的设置</h1>
      <label class="field">
        孩子昵称
        <input v-model="nickname" maxlength="12" />
      </label>
      <button class="btn" @click="saveName">保存昵称</button>
      <label class="row" style="margin-top: 16px;">
        <input type="checkbox" :checked="store.settings.preferFocusMode" @change="toggleFocus" />
        默认开启 25 分钟专注模式
      </label>
    </section>

    <section class="card panel">
      <h2>本地存储状态</h2>
      <p>学习记录、考试成绩、积分、兑换记录和休闲游戏通行证只保存在这台设备的浏览器里，不会上传到 GitHub。</p>
      <p>已用空间：{{ formatBytes(storage.usage) }} / {{ formatBytes(storage.quota) }}</p>
      <p>持久化授权：{{ storage.persisted ? '已获得' : '未获得，系统仍可能清理浏览器数据' }}</p>
      <p>上次备份：{{ store.settings.lastBackupAt || '还没有备份' }}</p>
      <p class="banner">iPad 浏览器存储并不是绝对永久的。建议定期导出学习档案。</p>
    </section>

    <section class="card panel stack">
      <h2>学习档案备份</h2>
      <button class="btn" @click="exportArchive">导出学习档案</button>
      <label class="field">
        导入学习档案
        <input type="file" accept="application/json" @change="onFile" />
      </label>
      <div v-if="preview" class="banner">
        将导入 {{ preview.summary.taskProgress }} 条进度、{{ preview.summary.examScores }} 条成绩、{{ preview.summary.pointsLedger }} 条积分流水，备份余额 {{ preview.summary.balance }}。
        导入可能影响现有记录。
      </div>
      <div class="row" v-if="preview">
        <button class="btn" @click="runImport('merge')">合并导入</button>
        <button class="btn coral" @click="confirmReplace">完整恢复</button>
      </div>
      <p v-if="message" class="banner" :class="failed ? 'error' : 'ok'">{{ message }}</p>
    </section>
  </main>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useChildStore } from '../stores/childStore'
import { backupFilename, exportBackup, importBackup, previewBackup } from '../../shared/services/backupService'
import { downloadJson } from '../../shared/utils/download'
import { formatBytes, getStorageStatus } from '../../shared/services/storageService'

const store = useChildStore()
const nickname = ref(store.settings.nickname)
const storage = ref({ persisted: false, usage: 0, quota: 0 })
const preview = ref<ReturnType<typeof previewBackup> | null>(null)
const pending = ref<unknown>(null)
const message = ref('')
const failed = ref(false)

onMounted(async () => {
  storage.value = await getStorageStatus()
  nickname.value = store.settings.nickname
})

async function saveName() {
  await store.updateNickname(nickname.value)
  message.value = '昵称已保存到本机'
}

async function toggleFocus(event: Event) {
  await store.updateFocusPreference((event.target as HTMLInputElement).checked)
}

async function exportArchive() {
  const backup = await exportBackup()
  downloadJson(backupFilename(), backup)
  await store.refreshLocal()
  message.value = '学习档案已导出'
}

async function onFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  try {
    pending.value = JSON.parse(await file.text())
    preview.value = previewBackup(pending.value)
    failed.value = false
    message.value = '备份文件校验通过，请选择导入方式'
  } catch (err) {
    preview.value = null
    failed.value = true
    message.value = err instanceof Error ? err.message : '导入文件格式不正确'
  }
}

async function runImport(mode: 'merge' | 'replace') {
  if (!pending.value) return
  try {
    const result = await importBackup(pending.value, mode)
    await store.refreshLocal()
    failed.value = false
    message.value = `导入完成：写入 ${result.imported} 条，跳过 ${result.skipped} 条。${result.conflicts[0] || ''}`
  } catch (err) {
    failed.value = true
    message.value = err instanceof Error ? err.message : '导入失败，原有数据未被破坏'
  }
}

async function confirmReplace() {
  const first = window.confirm('完整恢复会清空当前本地学习记录，确定继续吗？')
  if (!first) return
  const second = window.confirm('请再次确认：完整恢复后，当前设备上的原记录将被备份内容替换。')
  if (!second) return
  await runImport('replace')
}
</script>

<style scoped>
.panel { padding: 20px; margin-bottom: 16px; display: grid; gap: 12px; }
</style>
