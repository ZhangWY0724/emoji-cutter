<template>
  <div class="crop-canvas" v-if="image">
    <h3>✂️ 自由裁剪</h3>
    <p class="hint">在图片上拖拽选择要裁剪的区域，可多次选择</p>

    <div class="canvas-wrapper">
      <canvas
        ref="canvasRef"
        :width="canvasWidth"
        :height="canvasHeight"
        @mousedown="startDraw"
        @mousemove="drawing"
        @mouseup="endDraw"
        @mouseleave="endDraw"
      />
    </div>

    <div class="crop-regions" v-if="regions.length > 0">
      <div class="region-list">
        <div
          v-for="(region, index) in regions"
          :key="index"
          class="region-item"
        >
          <span>区域 {{ index + 1 }}</span>
          <span class="region-size">{{ region.width.toFixed(0) }} × {{ region.height.toFixed(0) }}</span>
          <button class="remove-btn" @click="removeRegion(index)" title="删除区域">✕</button>
        </div>
      </div>
      <div class="region-actions">
        <button class="btn btn-text" @click="clearRegions">清空所有</button>
        <button class="btn btn-primary" @click="cropRegions">裁剪选中区域</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'

interface Region {
  x: number
  y: number
  width: number
  height: number
}

const props = defineProps<{
  image: HTMLImageElement | null
}>()

const emit = defineEmits<{
  (e: 'crop', regions: Region[]): void
}>()

const canvasRef = ref<HTMLCanvasElement>()
const canvasWidth = ref(600)
const canvasHeight = ref(400)
const regions = ref<Region[]>([])

let isDrawing = false
let startX = 0
let startY = 0
let currentX = 0
let currentY = 0
let scale = 1

function drawCanvas() {
  const canvas = canvasRef.value
  if (!canvas || !props.image) return

  const ctx = canvas.getContext('2d')!

  // 计算缩放比例
  const maxWidth = 600
  const maxHeight = 400
  scale = Math.min(maxWidth / props.image.width, maxHeight / props.image.height, 1)

  canvasWidth.value = props.image.width * scale
  canvasHeight.value = props.image.height * scale

  // 使用 nextTick 确保 canvas 尺寸已更新
  setTimeout(() => {
    ctx.clearRect(0, 0, canvasWidth.value, canvasHeight.value)
    ctx.drawImage(props.image!, 0, 0, canvasWidth.value, canvasHeight.value)

    // 绘制已有区域
    ctx.strokeStyle = '#3b82f6' // Match --primary-color
    ctx.lineWidth = 2
    ctx.setLineDash([5, 5])
    ctx.fillStyle = 'rgba(59, 130, 246, 0.1)' // Match --primary-light with opacity

    regions.value.forEach((region) => {
      ctx.fillRect(
        region.x * scale,
        region.y * scale,
        region.width * scale,
        region.height * scale
      )
      ctx.strokeRect(
        region.x * scale,
        region.y * scale,
        region.width * scale,
        region.height * scale
      )
    })

    // 绘制当前正在选择的区域
    if (isDrawing) {
      ctx.strokeStyle = '#10b981' // Match --success-color
      ctx.setLineDash([])
      ctx.fillStyle = 'rgba(16, 185, 129, 0.1)'
      
      const width = currentX - startX
      const height = currentY - startY
      
      ctx.fillRect(startX, startY, width, height)
      ctx.strokeRect(startX, startY, width, height)
    }
  }, 0)
}

function startDraw(e: MouseEvent) {
  const rect = canvasRef.value!.getBoundingClientRect()
  startX = e.clientX - rect.left
  startY = e.clientY - rect.top
  isDrawing = true
}

function drawing(e: MouseEvent) {
  if (!isDrawing) return
  const rect = canvasRef.value!.getBoundingClientRect()
  currentX = e.clientX - rect.left
  currentY = e.clientY - rect.top
  drawCanvas()
}

function endDraw() {
  if (!isDrawing) return
  isDrawing = false

  const width = Math.abs(currentX - startX)
  const height = Math.abs(currentY - startY)

  // 忽略太小的选区
  if (width > 10 && height > 10) {
    regions.value.push({
      x: Math.min(startX, currentX) / scale,
      y: Math.min(startY, currentY) / scale,
      width: width / scale,
      height: height / scale
    })
  }

  drawCanvas()
}

function removeRegion(index: number) {
  regions.value.splice(index, 1)
  drawCanvas()
}

function clearRegions() {
  regions.value = []
  drawCanvas()
}

function cropRegions() {
  emit('crop', [...regions.value])
}

watch(
  () => props.image,
  () => {
    regions.value = []
    drawCanvas()
  }
)

onMounted(() => {
  drawCanvas()
})
</script>

<style scoped>
.crop-canvas {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
}

h3 {
  margin: 0 0 8px 0;
  font-size: 16px;
  color: var(--text-primary);
  align-self: flex-start;
}

.hint {
  margin: 0 0 16px 0;
  font-size: 13px;
  color: var(--text-secondary);
  align-self: flex-start;
}

.canvas-wrapper {
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  overflow: hidden;
  display: inline-block;
  cursor: crosshair;
  box-shadow: var(--shadow-md);
  background: repeating-conic-gradient(#f8fafc 0% 25%, #ffffff 0% 50%) 50% / 20px 20px;
}

canvas {
  display: block;
}

.crop-regions {
  width: 100%;
  margin-top: 20px;
  padding: 16px;
  background: var(--bg-color);
  border-radius: var(--radius-md);
}

.region-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

.region-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  background: white;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  font-size: 13px;
  color: var(--text-primary);
  box-shadow: var(--shadow-sm);
}

.region-size {
  color: var(--text-tertiary);
  font-size: 12px;
  font-family: monospace;
}

.remove-btn {
  width: 20px;
  height: 20px;
  border: none;
  border-radius: 50%;
  background: #fee2e2;
  color: #ef4444;
  cursor: pointer;
  font-size: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all var(--transition-fast);
}

.remove-btn:hover {
  background: #ef4444;
  color: white;
}

.region-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.btn {
  padding: 8px 16px;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.btn-text {
  background: transparent;
  color: var(--text-secondary);
}

.btn-text:hover {
  color: var(--text-primary);
  background: rgba(0, 0, 0, 0.05);
}

.btn-primary {
  background: var(--primary-color);
  color: white;
}

.btn-primary:hover {
  background: var(--primary-hover);
  box-shadow: var(--shadow-sm);
}
</style>