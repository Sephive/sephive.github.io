<template>
  <div class="chart-wrap">
    <svg v-if="points.length" class="chart" viewBox="0 0 640 280" role="img" :aria-label="label">
      <line v-for="tick in yTicks" :key="tick" class="grid" x1="48" :y1="yOf(tick)" x2="616" :y2="yOf(tick)" />
      <text v-for="tick in yTicks" :key="`label-${tick}`" class="axis" x="40" :y="yOf(tick) + 4" text-anchor="end">{{ tick }}</text>
      <polyline class="line" :points="linePoints" />
      <g v-for="(point, index) in plotted" :key="point.id">
        <circle class="dot" :cx="point.x" :cy="point.y" r="6" />
        <text class="value" :x="point.x" :y="point.y - 12" text-anchor="middle">{{ point.percent }}</text>
        <text class="axis date" :x="point.x" y="262" text-anchor="middle">{{ shortDate(point.exam_date, index) }}</text>
      </g>
    </svg>
    <p v-else class="muted empty">还没有可画的成绩曲线。先记下一次考试吧。</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { TrendPoint } from '../../shared/services/examScoreService'

const props = defineProps<{
  points: TrendPoint[]
  label?: string
}>()

const yTicks = [0, 25, 50, 75, 100]
const label = computed(() => props.label || '成绩趋势图')

function yOf(percent: number) {
  return 28 + ((100 - percent) / 100) * 200
}

const plotted = computed(() => {
  const count = props.points.length
  return props.points.map((point, index) => {
    const x = count === 1 ? 332 : 64 + (index / (count - 1)) * 536
    return { ...point, x, y: yOf(point.percent) }
  })
})

const linePoints = computed(() => plotted.value.map((point) => `${point.x},${point.y}`).join(' '))

function shortDate(date: string, index: number) {
  if (props.points.length > 8 && index % 2 === 1) return ''
  return date.slice(5)
}
</script>

<style scoped>
.chart-wrap { width: 100%; overflow-x: auto; }
.chart { width: 100%; min-width: 320px; height: auto; display: block; }
.grid { stroke: #ead7b8; stroke-width: 1; }
.axis { fill: #7a5b4a; font-size: 12px; font-weight: 700; }
.line { fill: none; stroke: #2f8f4e; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
.dot { fill: #ffb703; stroke: #3a2a22; stroke-width: 2; }
.value { fill: #3a2a22; font-size: 12px; font-weight: 800; }
.empty { margin: 12px 0 0; }
</style>
