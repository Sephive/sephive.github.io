<template>
  <div class="avatar-wrap" :class="{ plain: !badge }">
    <img class="avatar" :src="src" alt="孩子头像" />
    <span v-if="badge" class="mode">孩子模式</span>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ badge?: boolean }>(), { badge: true })

const src = `${import.meta.env.BASE_URL}avatars/child-avatar.jpg`
</script>

<style scoped>
/* extra height leaves room for the badge */
.avatar-wrap {
  position: relative;
  width: 84px;
  height: 96px;
  flex: 0 0 auto;
}
.avatar {
  width: 84px;
  height: 84px;
  border-radius: 50%;
  object-fit: cover;
  object-position: center 42%;
  border: 3px solid #f0c14d;
  background: #fff8ee;
  display: block;
}
.plain { height: 84px; }
.mode {
  position: absolute;
  left: 50%;
  bottom: -8px;
  transform: translateX(-50%);
  white-space: nowrap;
  padding: 2px 8px;
  border-radius: 999px;
  background: #fff;
  border: 2px solid #f0a020;
  color: #e07a12;
  font-size: 11px;
  font-weight: 800;
  line-height: 1.3;
}
@media (max-width: 800px) {
  .avatar-wrap {
    width: 72px;
    height: 84px;
  }
  .avatar {
    width: 72px;
    height: 72px;
  }
  .plain { height: 72px; }
  .mode { font-size: 10px; padding: 1px 7px; }
}
</style>
