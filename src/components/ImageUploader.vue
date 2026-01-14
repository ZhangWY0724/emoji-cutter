<template>
  <div
    class="image-uploader"
    :class="{ 'is-dragover': isDragover, 'has-image': !!imageUrl }"
    @dragover.prevent="handleDragOver"
    @dragleave.prevent="handleDragLeave"
    @drop.prevent="handleDrop"
    @paste="handlePaste"
    @click="triggerInput"
  >
    <input
      ref="fileInput"
      type="file"
      accept="image/*"
      style="display: none"
      @change="handleFileChange"
    />

    <div v-if="!imageUrl" class="upload-placeholder">
      <div class="icon-circle">
        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
      </div>
      <div class="upload-text">
        <p class="primary-text">点击或拖拽上传图片</p>
        <p class="secondary-text">支持 JPG, PNG, WebP • Ctrl+V 粘贴</p>
      </div>
    </div>

    <div v-else class="preview-container">
      <div class="image-wrapper" ref="imageWrapper">
        <img
          ref="previewImg"
          :src="imageUrl"
          alt="预览图片"
          class="preview-image"
          @load="updateGridSize"
        />
        <!-- 虚线网格覆盖层 -->
        <div
          v-if="showGrid && rows > 0 && cols > 0"
          ref="gridOverlay"
          class="grid-overlay"
          :style="gridOverlayStyle"
        >
          <!-- 水平线 -->
          <div
            v-for="(pos, index) in rowLines"
            :key="'h-' + index"
            class="grid-line horizontal"
            :class="{ 'is-dragging': draggingLine?.type === 'row' && draggingLine?.index === index }"
            :style="{ top: pos + '%' }"
            @mousedown.stop.prevent="startDrag('row', index)"
            @click.stop
          >
             <div class="drag-handle"></div>
          </div>
          <!-- 垂直线 -->
          <div
            v-for="(pos, index) in colLines"
            :key="'v-' + index"
            class="grid-line vertical"
            :class="{ 'is-dragging': draggingLine?.type === 'col' && draggingLine?.index === index }"
            :style="{ left: pos + '%' }"
            @mousedown.stop.prevent="startDrag('col', index)"
            @click.stop
          >
             <div class="drag-handle"></div>
          </div>
        </div>
      </div>
      
      <div class="overlay-actions">
         <button class="remove-btn" @click.stop="removeImage" title="移除图片">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
         </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'

const props = defineProps<{
  rows?: number
  cols?: number
  showGrid?: boolean
  marginTop?: number
  marginBottom?: number
  marginLeft?: number
  marginRight?: number
}>()

const emit = defineEmits<{
  (e: 'imageLoaded', image: HTMLImageElement, url: string): void
  (e: 'imageRemoved'): void
  (e: 'gridChanged', grid: { rows: number[], cols: number[] }): void
}>()

// 获取带默认值的属性
const rows = computed(() => props.rows || 0)
const cols = computed(() => props.cols || 0)
const showGrid = computed(() => props.showGrid ?? true)
const marginTop = computed(() => props.marginTop || 0)
const marginBottom = computed(() => props.marginBottom || 0)
const marginLeft = computed(() => props.marginLeft || 0)
const marginRight = computed(() => props.marginRight || 0)

const fileInput = ref<HTMLInputElement>()
const previewImg = ref<HTMLImageElement>()
const gridOverlay = ref<HTMLDivElement>()
const imageUrl = ref<string>('')
const isDragover = ref(false)
const imgSize = ref({ width: 0, height: 0 })
const imgScale = ref(1)

// 可拖动的网格线位置 (百分比 0-100)
const rowLines = ref<number[]>([])
const colLines = ref<number[]>([])

// 拖拽状态
const draggingLine = ref<{ type: 'row' | 'col', index: number } | null>(null)

// 监听行列变化，初始化网格线
watch([rows, cols], () => {
  resetGridLines()
}, { immediate: true })

function resetGridLines() {
  const r = rows.value
  const c = cols.value
  
  if (r > 1) {
    rowLines.value = Array.from({ length: r - 1 }, (_, i) => (i + 1) / r * 100)
  } else {
    rowLines.value = []
  }

  if (c > 1) {
    colLines.value = Array.from({ length: c - 1 }, (_, i) => (i + 1) / c * 100)
  } else {
    colLines.value = []
  }
  
  emitGridChange()
}

function emitGridChange() {
  emit('gridChanged', {
    rows: [...rowLines.value],
    cols: [...colLines.value]
  })
}

// 拖拽逻辑
function startDrag(type: 'row' | 'col', index: number) {
  if (!gridOverlay.value) return
  
  draggingLine.value = { type, index }
  
  window.addEventListener('mousemove', handleDrag)
  window.addEventListener('mouseup', stopDrag)
}

function handleDrag(event: MouseEvent) {
  if (!draggingLine.value || !gridOverlay.value) return
  
  const rect = gridOverlay.value.getBoundingClientRect()
  const type = draggingLine.value.type
  const index = draggingLine.value.index
  
  if (type === 'row') {
    let relativeY = event.clientY - rect.top
    // 限制在容器内
    relativeY = Math.max(0, Math.min(relativeY, rect.height))
    
    // 计算百分比
    let percentage = (relativeY / rect.height) * 100
    
    // 限制在相邻线之间 (留出一点最小间距，例如 1%)
    const prevLine = index > 0 ? rowLines.value[index - 1] : 0
    const nextLine = index < rowLines.value.length - 1 ? rowLines.value[index + 1] : 100
    
    percentage = Math.max((prevLine || 0) + 1, Math.min(percentage, (nextLine || 100) - 1))
    
    rowLines.value[index] = percentage
  } else {
    let relativeX = event.clientX - rect.left
    // 限制在容器内
    relativeX = Math.max(0, Math.min(relativeX, rect.width))
    
    // 计算百分比
    let percentage = (relativeX / rect.width) * 100
    
    // 限制在相邻线之间
    const prevLine = index > 0 ? colLines.value[index - 1] : 0
    const nextLine = index < colLines.value.length - 1 ? colLines.value[index + 1] : 100
    
    percentage = Math.max((prevLine || 0) + 1, Math.min(percentage, (nextLine || 100) - 1))
    
    colLines.value[index] = percentage
  }
}

function stopDrag() {
  draggingLine.value = null
  window.removeEventListener('mousemove', handleDrag)
  window.removeEventListener('mouseup', stopDrag)
  emitGridChange()
}

onUnmounted(() => {
  window.removeEventListener('mousemove', handleDrag)
  window.removeEventListener('mouseup', stopDrag)
})

// 网格覆盖层样式
const gridOverlayStyle = computed(() => {
  const top = marginTop.value * imgScale.value
  const bottom = marginBottom.value * imgScale.value
  const left = marginLeft.value * imgScale.value
  const right = marginRight.value * imgScale.value

  const width = Math.max(0, imgSize.value.width - left - right)
  const height = Math.max(0, imgSize.value.height - top - bottom)

  return {
    top: top + 'px',
    left: left + 'px',
    width: width + 'px',
    height: height + 'px'
  }
})

function updateGridSize() {
  if (previewImg.value) {
    imgSize.value = {
      width: previewImg.value.offsetWidth,
      height: previewImg.value.offsetHeight
    }
    // Calculate scale (displayed width / natural width)
    if (previewImg.value.naturalWidth > 0) {
      imgScale.value = previewImg.value.offsetWidth / previewImg.value.naturalWidth
    } else {
      imgScale.value = 1
    }
  }
}

function triggerInput() {
  if (!imageUrl.value) {
    fileInput.value?.click()
  }
}

function handleDragOver() {
  isDragover.value = true
}

function handleDragLeave() {
  isDragover.value = false
}

function handleDrop(e: DragEvent) {
  isDragover.value = false
  const files = e.dataTransfer?.files
  if (files && files.length > 0) {
    processFile(files[0]!)
  }
}

function handlePaste(e: ClipboardEvent) {
  const items = e.clipboardData?.items
  if (items) {
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile()
        if (file) {
          processFile(file)
        }
        break
      }
    }
  }
}

function handleFileChange(e: Event) {
  const target = e.target as HTMLInputElement
  const files = target.files
  if (files && files.length > 0) {
    processFile(files[0]!)
  }
}

function processFile(file: File) {
  if (!file.type.startsWith('image/')) {
    alert('请上传图片文件')
    return
  }

  const reader = new FileReader()
  reader.onload = (e) => {
    const url = e.target?.result as string
    imageUrl.value = url

    const img = new Image()
    img.onload = () => {
      emit('imageLoaded', img, url)
      resetGridLines() // Reset grid lines on new image
    }
    img.src = url
  }
  reader.readAsDataURL(file)
}

function removeImage() {
  imageUrl.value = ''
  if (fileInput.value) {
    fileInput.value.value = ''
  }
  emit('imageRemoved')
}

// 监听全局粘贴事件
if (typeof window !== 'undefined') {
  window.addEventListener('paste', handlePaste)
}
</script>

<style scoped>
.image-uploader {
  width: 100%;
  min-height: 360px;
  border: 2px dashed var(--border-color);
  border-radius: var(--radius-lg);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all var(--transition-normal);
  background: white;
  position: relative;
  overflow: hidden;
}

.image-uploader:hover,
.image-uploader.is-dragover {
  border-color: var(--primary-color);
  background: var(--primary-light);
}

.image-uploader.has-image {
  border-style: solid;
  background: #f8fafc; /* subtle checkboard background could go here */
  cursor: default;
}

.upload-placeholder {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 32px;
}

.icon-circle {
  width: 64px;
  height: 64px;
  background: var(--primary-light);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--primary-color);
  margin-bottom: 8px;
  transition: transform var(--transition-fast);
}

.image-uploader:hover .icon-circle {
  transform: scale(1.1);
}

.upload-text .primary-text {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 4px;
}

.upload-text .secondary-text {
  font-size: 13px;
  color: var(--text-tertiary);
}

.preview-container {
  position: relative;
  width: 100%;
  height: 100%;
  padding: 24px;
  display: flex;
  justify-content: center;
  align-items: center;
}

.image-wrapper {
  position: relative;
  display: inline-block;
  line-height: 0;
  box-shadow: var(--shadow-md);
  border-radius: 4px;
  overflow: hidden;
}

.preview-image {
  max-width: 100%;
  max-height: 500px;
  display: block;
}

.grid-overlay {
  position: absolute;
  top: 0;
  left: 0;
  /* pointer-events: none; REMOVED to allow interaction */
  border: 1px solid rgba(59, 130, 246, 0.5);
  box-sizing: border-box;
}

.grid-line {
  position: absolute;
  background: transparent;
  pointer-events: auto; /* Enable pointer events on lines */
  z-index: 10;
}

.grid-line.horizontal {
  left: 0;
  right: 0;
  height: 1px; /* Base height */
  border-top: 1px dashed rgba(255, 255, 255, 0.9);
  box-shadow: 0 1px 0 rgba(0, 0, 0, 0.6);
  cursor: ns-resize;
}

.grid-line.vertical {
  top: 0;
  bottom: 0;
  width: 1px; /* Base width */
  border-left: 1px dashed rgba(255, 255, 255, 0.9);
  box-shadow: 1px 0 0 rgba(0, 0, 0, 0.6);
  cursor: ew-resize;
}

/* Drag Handle area (invisible but larger hit area) */
.grid-line .drag-handle {
  position: absolute;
  background: transparent;
}

.grid-line.horizontal .drag-handle {
  top: -4px;
  bottom: -4px;
  left: 0;
  right: 0;
  height: 9px;
}

.grid-line.vertical .drag-handle {
  left: -4px;
  right: -4px;
  top: 0;
  bottom: 0;
  width: 9px;
}

.grid-line:hover,
.grid-line.is-dragging {
  border-color: #fbbf24; /* Amber color on hover */
  box-shadow: 0 0 4px rgba(0,0,0,0.5);
  z-index: 20;
}

.grid-line.horizontal:hover,
.grid-line.horizontal.is-dragging {
  border-top-style: solid;
  border-top-width: 2px;
}

.grid-line.vertical:hover,
.grid-line.vertical.is-dragging {
  border-left-style: solid;
  border-left-width: 2px;
}

.overlay-actions {
  position: absolute;
  top: 16px;
  right: 16px;
  z-index: 10;
}

.remove-btn {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 50%;
  background: white;
  color: var(--text-secondary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: var(--shadow-md);
  transition: all var(--transition-fast);
}

.remove-btn:hover {
  background: #fee2e2;
  color: #ef4444;
  transform: scale(1.1);
}
</style>