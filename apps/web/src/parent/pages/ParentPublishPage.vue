<template>
  <main class="page">
    <section class="card panel">
      <h1>直接保存</h1>
      <p>家长端点保存后会直接更新作业和配置，不需要下载文件，也不需要在电脑上手动 Git 推送。</p>
      <p>本地打开时写入这台电脑的数据文件。打开 <code>https://sephive.github.io/parent</code> 时，会直接保存到线上仓库，孩子端刷新后即可看到。</p>
      <ul>
        <li>今日作业：<code>data/assignments/{{ filename }}</code></li>
        <li>学科：<code>data/subjects.json</code></li>
        <li>积分规则：<code>data/config/points-rules.json</code></li>
        <li>奖励：<code>data/config/rewards.json</code></li>
      </ul>
    </section>

    <section class="card panel">
      <h2>线上保存令牌</h2>
      <p>线上保存需要一枚只保存在这台浏览器里的 GitHub 令牌。令牌不会写进仓库，也不会发给孩子端。</p>
      <p>请创建只能写入 <code>Sephive/sephive.github.io</code>、权限为 Contents 读写的 fine-grained token。</p>
      <p>当前状态：{{ tokenReady ? '这台浏览器已保存令牌' : '还没有保存令牌' }}</p>
      <label class="field">
        GitHub 令牌
        <input v-model="tokenInput" type="password" autocomplete="off" placeholder="粘贴令牌后点保存" />
      </label>
      <div class="row">
        <button class="btn" type="button" @click="saveToken">保存令牌</button>
        <button class="btn secondary" type="button" :disabled="!tokenReady" @click="removeToken">清除令牌</button>
      </div>
      <p v-if="tokenMessage" class="banner" :class="tokenFailed ? 'error' : 'ok'">{{ tokenMessage }}</p>
    </section>

    <section class="card panel">
      <h2>今日作业预览</h2>
      <div class="row">
        <button class="btn" :disabled="saving" @click="saveAssignment">{{ saving ? '保存中…' : '保存今日作业' }}</button>
        <router-link class="btn secondary" to="/parent/assignments">去编辑作业</router-link>
      </div>
      <p v-if="message" class="banner" :class="failed ? 'error' : 'ok'">{{ message }}</p>
      <pre>{{ preview }}</pre>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useParentStore } from '../stores/parentStore'
import { saveAssignmentToLocalData, saveNotice } from '../../shared/services/localAssignmentSave'
import { clearGithubToken, hasGithubToken, setGithubToken } from '../../shared/services/githubToken'

const store = useParentStore()
const message = ref('')
const failed = ref(false)
const saving = ref(false)
const tokenInput = ref('')
const tokenReady = ref(hasGithubToken())
const tokenMessage = ref('')
const tokenFailed = ref(false)
const filename = computed(() => `${store.date}.json`)
const preview = computed(() => {
  try {
    return JSON.stringify(store.assignmentJson(), null, 2)
  } catch (err) {
    return err instanceof Error ? err.message : '无法生成预览'
  }
})

function saveToken() {
  if (!tokenInput.value.trim()) {
    tokenFailed.value = true
    tokenMessage.value = '请先粘贴 GitHub 令牌'
    return
  }
  setGithubToken(tokenInput.value)
  tokenInput.value = ''
  tokenReady.value = true
  tokenFailed.value = false
  tokenMessage.value = '令牌已保存在这台浏览器'
}

function removeToken() {
  clearGithubToken()
  tokenReady.value = false
  tokenFailed.value = false
  tokenMessage.value = '已清除这台浏览器里的令牌'
}

async function saveAssignment() {
  saving.value = true
  try {
    const assignment = store.assignmentJson()
    const result = await saveAssignmentToLocalData(assignment)
    store.markAssignmentSaved(assignment)
    failed.value = false
    message.value = saveNotice(result)
  } catch (err) {
    failed.value = true
    message.value = err instanceof Error ? err.message : '保存作业失败'
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.panel { padding: 24px; display: grid; gap: 12px; margin-bottom: 16px; }
.panel p, .panel ul { margin: 0; }
.field { display: grid; gap: 6px; font-weight: 700; }
.field input {
  min-height: 42px;
  border: 2px solid var(--line);
  border-radius: 12px;
  padding: 8px 10px;
}
pre { overflow: auto; background: #17382b; color: #f7f1e6; padding: 16px; border-radius: 16px; }
</style>
