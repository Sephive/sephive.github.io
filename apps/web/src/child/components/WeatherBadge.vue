<template>
  <div class="weather" :class="{ compact }" :title="hint">
    <span class="icon">{{ weather?.icon || '🌈' }}</span>
    <div>
      <strong>{{ weather ? `${weather.temperature}°` : '--' }}</strong>
      <small>{{ weather ? `${weather.city} · ${weather.label}` : hint }}</small>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { fetchLocalWeather, type WeatherSnapshot } from '../../shared/services/weatherService'

withDefaults(defineProps<{ compact?: boolean }>(), { compact: false })

const weather = ref<WeatherSnapshot | null>(null)
const hint = ref('天气读取中')

onMounted(async () => {
  try {
    weather.value = await fetchLocalWeather()
    hint.value = `${weather.value.city}天气`
  } catch {
    hint.value = '天气暂不可用'
  }
})
</script>

<style scoped>
.weather {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 132px;
  padding: 8px 12px;
  border: 3px solid var(--line);
  border-radius: 20px;
  background: #e8f6ff;
  box-shadow: 0 4px 0 rgba(58, 42, 34, 0.12);
}
.icon { font-size: 28px; }
strong { display: block; font-size: 22px; line-height: 1; }
small { color: var(--ink-soft); font-weight: 700; }
.weather.compact {
  min-width: 0;
  padding: 4px 8px;
  border-width: 2px;
  border-radius: 999px;
  box-shadow: none;
  background: #fff8ee;
}
.weather.compact .icon { font-size: 18px; }
.weather.compact strong { font-size: 14px; }
.weather.compact small { font-size: 11px; }
@media (max-width: 800px) {
  .weather.compact { padding: 4px 8px; gap: 4px; }
  .weather.compact small { display: none; }
  .weather.compact strong { font-size: 13px; }
}
</style>
