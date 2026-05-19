<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import moment from 'moment-timezone'

// Define props
const props = defineProps({
  size: {
    type: Number,
    default: 200, // Default clock size
  },
  timezone: {
    type: String,
    default: 'UTC', // Default timezone
  },
  city: {
    type: String,
    default: 'City', // Default city name
  },
})

// Template ref for the canvas
const clockCanvas = ref(null)
// Reactive state for the digital time
const formattedTime = ref('')
// Store canvas context
const ctx = ref(null)
// Store the interval ID
let clockInterval = null

// --- Methods converted to functions ---

const drawHand = (context, center, angle, length, width, color) => {
  const radian = (angle * Math.PI) / 180
  const x = center + Math.cos(radian - Math.PI / 2) * length
  const y = center + Math.sin(radian - Math.PI / 2) * length

  context.beginPath()
  context.moveTo(center, center)
  context.lineTo(x, y)
  context.strokeStyle = color
  context.lineWidth = width
  context.lineCap = 'round'
  context.stroke()
}

const drawClock = (hours, minutes, seconds) => {
  const canvas = clockCanvas.value
  const context = ctx.value
  if (!context) return

  const radius = props.size / 2
  context.clearRect(0, 0, canvas.width, canvas.height)

  // Draw clock face (white background with border)
  context.beginPath()
  context.arc(radius, radius, radius, 0, 2 * Math.PI)
  context.fillStyle = 'white'
  context.fill()

  // Draw border
  context.beginPath()
  context.arc(radius, radius, radius - 1, 0, 2 * Math.PI)
  context.strokeStyle = 'rgba(0, 0, 0, 0.2)'
  context.lineWidth = props.size * 0.02
  context.stroke()

  // Draw hour hand
  drawHand(context, radius, (hours + minutes / 60) * 30, radius * 0.5, radius * 0.1, '#FFC0CB') // Pink

  // Draw minute hand
  drawHand(context, radius, (minutes + seconds / 60) * 6, radius * 0.7, radius * 0.09, '#FFC0CB') // Pink

  // Draw second hand (purple)
  drawHand(context, radius, seconds * 6, radius * 0.85, radius * 0.01, '#000') // Black

  // Draw center circle
  context.beginPath()
  context.arc(radius, radius, radius * 0.02, 0, 2 * Math.PI)
  context.fillStyle = '#FFFFFF'
  context.fill()
}

const updateClock = () => {
  const now = moment().tz(props.timezone)
  const hours = now.hours() % 12
  const minutes = now.minutes()
  const seconds = now.seconds()

  // Update formatted time
  formattedTime.value = now.format('HH:mm')

  // Draw the clock
  drawClock(hours, minutes, seconds)
}

// --- Lifecycle Hooks ---

onMounted(() => {
  ctx.value = clockCanvas.value.getContext('2d')
  updateClock() // Initial draw
  clockInterval = setInterval(updateClock, 1000) // Update every second
})

onUnmounted(() => {
  if (clockInterval) {
    clearInterval(clockInterval) // Clear interval on component destroy
  }
})
</script>

<template>
  <div class="clock-container">
    <canvas ref="clockCanvas" :width="size" :height="size"></canvas>
    <div class="clock-labels">
      <div class="city-name">{{ city }}</div>
      <div class="current-time">{{ formattedTime }}</div>
    </div>
  </div>
</template>

<style scoped>
.clock-container {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  background: transparent;
  padding: 5px;
}

.clock-labels {
  text-align: center;
  margin-top: 10px;
}

.city-name {
  font-weight: bold;
  font-size: 11px;
}

.current-time {
  font-size: 10px;
  color: #555;
}
</style>
