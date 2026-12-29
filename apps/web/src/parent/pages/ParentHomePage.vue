<template>
  <main class="page">
    <section class="card panel">
      <h1>家长工作台</h1>
      <p>这里用来编辑作业、规则和奖励，并导出 JSON。孩子的完成情况保存在 iPad 本地，家长端看不到实时学习进度。</p>
      <div class="grid">
        <router-link class="tile" to="/parent/assignments">今日作业管理</router-link>
        <router-link class="tile" to="/parent/history">历史作业</router-link>
        <router-link class="tile" to="/parent/subjects">学科配置</router-link>
        <router-link class="tile" to="/parent/points">积分规则配置</router-link>
        <router-link class="tile" to="/parent/rewards">奖励配置</router-link>
        <router-link class="tile" to="/parent/publish">JSON 导出与 Git 发布</router-link>
      </div>
    </section>
  </main>
</template>

<style scoped>
.panel { padding: 24px; }
.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 18px; }
.tile {
  min-height: 110px;
  border-radius: 20px;
  background: var(--paper);
  display: grid;
  place-items: center;
  font-weight: 700;
  padding: 16px;
  text-align: center;
}
@media (max-width: 800px) {
  .grid { grid-template-columns: 1fr 1fr; }
}
</style>
