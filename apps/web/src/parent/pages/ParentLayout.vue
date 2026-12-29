<template>
  <div class="parent-shell">
    <header class="top">
      <router-link to="/parent" class="brand">小伴学 · 家长端</router-link>
      <nav>
        <router-link to="/parent/assignments">今日作业</router-link>
        <router-link to="/parent/history">历史作业</router-link>
        <router-link to="/parent/subjects">学科</router-link>
        <router-link to="/parent/points">积分规则</router-link>
        <router-link to="/parent/rewards">奖励</router-link>
        <router-link to="/parent/publish">发布说明</router-link>
      </nav>
    </header>
    <router-view />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useParentStore } from '../stores/parentStore'

const store = useParentStore()
onMounted(() => store.init())
</script>

<style scoped>
.top {
  position: sticky;
  top: 0;
  z-index: 5;
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: center;
  padding: calc(12px + var(--safe-top)) 20px 12px;
  background: rgba(243, 236, 223, 0.92);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--line);
}
.brand { font-family: "ZCOOL XiaoWei", serif; font-size: 24px; }
nav { display: flex; gap: 8px; flex-wrap: wrap; }
nav a {
  min-height: 40px;
  padding: 8px 12px;
  border-radius: 999px;
}
nav a.router-link-active { background: var(--forest); color: #f7f1e6; }
</style>
