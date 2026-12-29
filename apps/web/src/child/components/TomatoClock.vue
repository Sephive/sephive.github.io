<template>
  <div class="pomodoro" :class="{ running, paused }">
    <div class="calyx" aria-hidden="true">
      <span class="leaf left"></span>
      <span class="stem"></span>
      <span class="leaf right"></span>
    </div>
    <div class="body">
      <div class="shine"></div>
      <div class="face">
        <span v-for="mark in 12" :key="mark" class="mark" :style="{ transform: `rotate(${mark * 30}deg)` }"></span>
        <div class="hand minute" :style="{ transform: `rotate(${minuteAngle}deg)` }"></div>
        <div class="hand second" :style="{ transform: `rotate(${secondAngle}deg)` }"></div>
        <div class="hub"></div>
      </div>
      <svg v-if="focusMode" class="ring" viewBox="0 0 120 120" aria-hidden="true">
        <circle class="track" cx="60" cy="60" r="54" />
        <circle class="progress" cx="60" cy="60" r="54" :style="{ strokeDashoffset: String(ringOffset) }" />
      </svg>
    </div>
    <p class="readout">{{ clockText }}</p>
    <p class="caption">{{ caption }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { formatClock } from '../../shared/utils/datetime'

const props = defineProps<{
  seconds: number
  running: boolean
  paused: boolean
  focusMode: boolean
  focusMinutes: number
}>()

const safeSeconds = computed(() => Math.max(0, props.seconds))
const secondAngle = computed(() => (safeSeconds.value % 60) * 6)
const minuteAngle = computed(() => ((safeSeconds.value % 3600) / 60) * 6)
const clockText = computed(() => formatClock(safeSeconds.value))
const caption = computed(() => {
  if (props.focusMode) return `专注番茄 ${props.focusMinutes} 分钟`
  if (props.running) return '时针正在走'
  if (props.paused) return '番茄钟暂停了'
  return '准备开始'
})
const ringOffset = computed(() => {
  const total = Math.max(1, props.focusMinutes * 60)
  const ratio = Math.min(1, safeSeconds.value / total)
  return 339.292 * (1 - ratio)
})
</script>

<style scoped>
.pomodoro {
  display: grid;
  justify-items: center;
  gap: 8px;
}
.calyx {
  position: relative;
  width: 120px;
  height: 34px;
  margin-bottom: -18px;
  z-index: 2;
}
.stem {
  position: absolute;
  left: 50%;
  bottom: 0;
  width: 12px;
  height: 28px;
  border-radius: 8px 8px 4px 4px;
  background: linear-gradient(#79c85a, #2f7a32);
  transform: translateX(-50%);
  box-shadow: inset -2px 0 0 rgba(0, 0, 0, 0.12);
}
.leaf {
  position: absolute;
  bottom: 4px;
  width: 42px;
  height: 18px;
  background: #49a83d;
  border-radius: 0 18px 4px 18px;
  box-shadow: inset 0 -3px 0 #2d7a28;
}
.leaf.left { left: 8px; transform: rotate(-18deg); }
.leaf.right { right: 8px; transform: scaleX(-1) rotate(-18deg); }
.body {
  position: relative;
  width: min(280px, 72vw);
  aspect-ratio: 1;
  border-radius: 48% 48% 46% 46%;
  background:
    radial-gradient(circle at 32% 28%, #ff8d7a 0 12%, transparent 13%),
    radial-gradient(circle at 50% 42%, #ff5a45 0 46%, #d62828 72%, #9d1c1c 100%);
  box-shadow:
    inset -16px -18px 0 rgba(120, 16, 16, 0.18),
    inset 10px 12px 0 rgba(255, 255, 255, 0.16),
    0 16px 0 #8d1a1a,
    0 22px 28px rgba(141, 26, 26, 0.28);
}
.shine {
  position: absolute;
  top: 18%;
  left: 18%;
  width: 28%;
  height: 16%;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.35);
  transform: rotate(-24deg);
}
.face {
  position: absolute;
  inset: 18%;
  border-radius: 50%;
  background:
    radial-gradient(circle at 50% 46%, #fffaf2 0 68%, #f3e2c4 100%);
  box-shadow: inset 0 0 0 6px rgba(122, 28, 28, 0.18);
}
.mark {
  position: absolute;
  inset: 0;
  transform-origin: center;
}
.mark::after {
  content: "";
  position: absolute;
  left: 50%;
  top: 8px;
  width: 4px;
  height: 10px;
  margin-left: -2px;
  border-radius: 4px;
  background: #7a2e2e;
}
.hand {
  position: absolute;
  left: 50%;
  bottom: 50%;
  transform-origin: 50% 100%;
  border-radius: 8px;
  transition: transform 0.95s linear;
}
.hand.minute {
  width: 8px;
  height: 28%;
  margin-left: -4px;
  background: #3a241c;
}
.hand.second {
  width: 4px;
  height: 38%;
  margin-left: -2px;
  background: #e23d3d;
}
.hub {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 16px;
  height: 16px;
  margin: -8px 0 0 -8px;
  border-radius: 50%;
  background: #3a241c;
  box-shadow: 0 0 0 4px #fff3d6;
}
.ring {
  position: absolute;
  inset: 6%;
  transform: rotate(-90deg);
}
.ring circle {
  fill: none;
  stroke-width: 6;
}
.track { stroke: rgba(255, 255, 255, 0.28); }
.progress {
  stroke: #fff3b0;
  stroke-linecap: round;
  stroke-dasharray: 339.292;
}
.running .body { animation: bob 1.6s ease-in-out infinite; }
.paused .hand { transition: none; }
.readout {
  margin: 8px 0 0;
  font-size: 42px;
  font-variant-numeric: tabular-nums;
  font-weight: 900;
  color: #7a241c;
}
.caption { margin: 0; color: #8a4a3a; font-weight: 700; }
@keyframes bob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
}
</style>
