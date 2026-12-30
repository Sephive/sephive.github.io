<template>
  <div class="bars">
    <div v-for="bar in bars" :key="bar.subject" class="bar-item">
      <div class="track">
        <div class="fill" :style="{ height: `${Math.max(8, bar.latestPercent)}%`, background: colorOf(bar.subject) }"></div>
      </div>
      <strong>{{ bar.latestPercent }}</strong>
      <span>{{ labelOf(bar.subject) }}</span>
      <small>平均 {{ bar.averagePercent }}</small>
    </div>
    <p v-if="!bars.length" class="muted">记下成绩后，这里会比较各学科最近一次得分。</p>
  </div>
</template>

<script setup lang="ts">
import type { SubjectScoreBar } from '../../shared/services/examScoreService'

const props = defineProps<{
  bars: SubjectScoreBar[]
  names: Record<string, string>
}>()

const palette: Record<string, string> = {
  chinese: '#ef5b4c',
  math: '#2f8f4e',
  english: '#3b82c4',
  reading: '#e09a1b',
  other: '#7c5cbf',
}

function colorOf(subject: string) {
  return palette[subject] || '#3a2a22'
}

function labelOf(subject: string) {
  return props.names[subject] || subject
}
</script>

<style scoped>
.bars {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(88px, 1fr));
  gap: 12px;
  align-items: end;
}
.bar-item {
  display: grid;
  justify-items: center;
  gap: 6px;
  text-align: center;
}
.track {
  width: 42px;
  height: 160px;
  border: 3px solid var(--line);
  border-radius: 18px;
  background: #fff7ea;
  display: flex;
  align-items: flex-end;
  overflow: hidden;
}
.fill { width: 100%; border-radius: 12px 12px 0 0; }
strong { font-size: 20px; }
span { font-weight: 800; }
small { color: var(--ink-soft); }
</style>
