<template>
  <main class="page home">
    <section class="hero card">
      <p class="eyebrow">家庭伴学 · 第一阶段</p>
      <h1>小伴学 KidPal</h1>
      <p class="lead">家长把今日作业发布到公开页面，孩子在 iPad 上完成学习。学习记录和积分只留在孩子的设备里。</p>
      <div class="entries">
        <router-link class="entry child" to="/child">
          <span>孩子端</span>
          <strong>开始今天的学习</strong>
        </router-link>
        <router-link class="entry parent" to="/parent">
          <span>家长端</span>
          <strong>编辑并导出作业</strong>
        </router-link>
      </div>
    </section>
  </main>
</template>

<style scoped>
.home { display: grid; place-items: center; min-height: 100vh; }
.hero { padding: 36px 28px; width: min(760px, 100%); }
.eyebrow { margin: 0 0 8px; color: var(--leaf); font-weight: 700; }
h1 { margin: 0; font-size: clamp(42px, 8vw, 72px); }
.lead { font-size: 18px; line-height: 1.7; max-width: 36em; }
.entries { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 28px; }
.entry {
  min-height: 140px;
  border-radius: 24px;
  padding: 22px;
  display: grid;
  align-content: space-between;
}
.entry span { font-size: 14px; opacity: 0.8; }
.entry strong { font-size: 28px; font-family: "ZCOOL XiaoWei", serif; }
.child { background: var(--forest); color: #f7f1e6; }
.parent { background: var(--amber-soft); color: var(--forest-deep); }
@media (max-width: 720px) {
  .entries { grid-template-columns: 1fr; }
}
</style>
