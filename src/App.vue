<template>
  <div class="app-container">
    <header class="app-header">
      <div class="logo-area">
        <span class="logo-icon">🎭</span>
        <div class="header-text">
          <h1>表情包切图工具</h1>
          <p class="subtitle">简单好用的在线表情包制作神器</p>
        </div>
      </div>
    </header>

    <main class="main-content">
      <div class="editor-grid">
        <!-- 左侧：工作区 -->
        <div class="panel work-panel">
          <div class="panel-header">
            <h2>工作区</h2>
            <span class="badge" v-if="currentImage">已加载图片</span>
          </div>
          
          <div class="canvas-container">
            <ImageUploader
              :rows="showGridPreview ? gridRows : 0"
              :cols="showGridPreview ? gridCols : 0"
              :showGrid="showGridPreview"
              :marginTop="marginTop"
              :marginBottom="marginBottom"
              :marginLeft="marginLeft"
              :marginRight="marginRight"
              @imageLoaded="handleImageLoaded"
              @imageRemoved="handleImageRemoved"
              @gridChanged="handleGridChanged"
            />

            <CropCanvas
              v-if="cutMode === 'crop' && currentImage"
              :image="currentImage"
              @crop="handleCropRegions"
            />
          </div>
        </div>

        <!-- 右侧：设置区 -->
        <div class="panel settings-panel">
          <div class="panel-header">
            <h2>设置</h2>
          </div>
          
          <div class="settings-content">
            <GridPresets
              v-model="gridPreset"
              v-model:customRows="customRows"
              v-model:customCols="customCols"
            />

            <div class="divider"></div>

            <CutSettings
              v-model="cutMode"
              v-model:bgColor="bgColor"
              v-model:tolerance="tolerance"
              v-model:resizeOutput="resizeOutput"
              v-model:outputWidth="outputWidth"
              v-model:outputHeight="outputHeight"
              v-model:outputFormat="outputFormat"
              v-model:marginTop="marginTop"
              v-model:marginBottom="marginBottom"
              v-model:marginLeft="marginLeft"
              v-model:marginRight="marginRight"
            />

            <div class="action-area">
              <button
                class="btn-primary-large"
                :disabled="!currentImage || isProcessing"
                @click="startCutting"
              >
                <span v-if="isProcessing" class="loading-spinner"></span>
                <span v-else>🔪 开始切割</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- 底部：预览区 -->
      <transition name="fade">
        <section class="panel preview-panel" v-if="cutResults.length > 0">
          <PreviewGrid
            :results="cutResults"
            :cols="displayCols"
            v-model:selectedIndices="selectedIndices"
            @downloadSelected="handleDownloadSelected"
            @downloadAll="handleDownloadAll"
          />
        </section>
      </transition>
    </main>

    <footer class="app-footer">
      <p>✨ 表情包切图工具 · 纯前端处理 · 安全无上传</p>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import ImageUploader from './components/ImageUploader.vue'
import GridPresets from './components/GridPresets.vue'
import CutSettings from './components/CutSettings.vue'
import PreviewGrid from './components/PreviewGrid.vue'
import CropCanvas from './components/CropCanvas.vue'
import {
  cutImageToGrid,
  cutImageByRegions,
  type CutResult
} from './utils/canvasHelper'
import { downloadAsZip, downloadSelected } from './utils/download'

// 图片状态
const currentImage = ref<HTMLImageElement | null>(null)
const imageUrl = ref('')

// 网格设置
const gridPreset = ref('4x4')
const customRows = ref(4)
const customCols = ref(4)
const customGridLines = ref<{ rows: number[], cols: number[] } | null>(null)

// 切割模式设置
const cutMode = ref('normal')
const bgColor = ref('#ffffff')
const tolerance = ref(30)

const resizeOutput = ref(false)
const outputWidth = ref(240)
const outputHeight = ref(240)
const outputFormat = ref('png')
const marginTop = ref(0)
const marginBottom = ref(0)
const marginLeft = ref(0)
const marginRight = ref(0)

// 处理状态
const isProcessing = ref(false)
const cutResults = ref<CutResult[]>([])
const selectedIndices = ref<number[]>([])

// 计算行列数
const gridRows = computed(() => {
  if (gridPreset.value === 'custom') return customRows.value
  const [rows] = gridPreset.value.split('x').map(Number)
  return rows ?? 4
})

const gridCols = computed(() => {
  if (gridPreset.value === 'custom') return customCols.value
  const [, cols] = gridPreset.value.split('x').map(Number)
  return cols ?? 4
})

// 当网格设置改变时，重置自定义网格线
watch([gridRows, gridCols, gridPreset], () => {
  customGridLines.value = null
})

const displayCols = computed(() => {
  // 自由裁剪模式下显示列数取决于结果数量
  if (cutMode.value === 'crop') {
    return Math.min(cutResults.value.length, 6)
  }
  return gridCols.value
})

// 是否显示网格预览（只在普通模式和透明模式下显示）
const showGridPreview = computed(() => {
  return cutMode.value === 'normal' || cutMode.value === 'transparent'
})

function handleImageLoaded(image: HTMLImageElement, url: string) {
  currentImage.value = image
  imageUrl.value = url
  cutResults.value = []
  selectedIndices.value = []
  customGridLines.value = null
}

function handleImageRemoved() {
  currentImage.value = null
  imageUrl.value = ''
  cutResults.value = []
  selectedIndices.value = []
  customGridLines.value = null
}

function handleGridChanged(grid: { rows: number[], cols: number[] }) {
  customGridLines.value = grid
}

async function startCutting() {
  if (!currentImage.value) return

  isProcessing.value = true
  cutResults.value = []
  selectedIndices.value = []

  try {
    const removeBackground = cutMode.value === 'transparent'

    if (cutMode.value === 'crop') {
      // 自由裁剪模式 - 需要用户先选择区域
      alert('请在左侧画布上框选要裁剪的区域，然后点击"裁剪选中区域"按钮')
    } else {
      // 网格切割模式（普通/透明）
      cutResults.value = await cutImageToGrid(
        currentImage.value,
        gridRows.value,
        gridCols.value,
        {
          removeBackground,
          bgColor: bgColor.value,
          tolerance: tolerance.value,
          outputSize: resizeOutput.value ? { width: outputWidth.value, height: outputHeight.value } : undefined,
          margins: { top: marginTop.value, bottom: marginBottom.value, left: marginLeft.value, right: marginRight.value },
          outputFormat: outputFormat.value,
          customGrid: customGridLines.value
        }
      )
    }
  } catch (error) {
    console.error('切割失败:', error)
    alert('切割失败，请重试')
  } finally {
    isProcessing.value = false
  }
}

async function handleCropRegions(regions: { x: number; y: number; width: number; height: number }[]) {
  if (!currentImage.value || regions.length === 0) return

  isProcessing.value = true

  try {
    cutResults.value = await cutImageByRegions(currentImage.value, regions, {
      removeBackground: cutMode.value === 'transparent',
      bgColor: bgColor.value,
      tolerance: tolerance.value,
      outputSize: resizeOutput.value ? { width: outputWidth.value, height: outputHeight.value } : undefined,
      outputFormat: outputFormat.value
    })
  } catch (error) {
    console.error('裁剪失败:', error)
    alert('裁剪失败，请重试')
  } finally {
    isProcessing.value = false
  }
}

async function handleDownloadSelected() {
  if (selectedIndices.value.length === 0) return
  await downloadSelected(cutResults.value, selectedIndices.value)
}

async function handleDownloadAll() {
  await downloadAsZip(cutResults.value, 'emojis')
}
</script>

<style scoped>
.app-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-header {
  padding: 20px 0 32px;
}

.logo-area {
  display: flex;
  align-items: center;
  gap: 16px;
}

.logo-icon {
  font-size: 42px;
  background: white;
  width: 64px;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}

.header-text h1 {
  font-size: 28px;
  font-weight: 800;
  color: var(--text-primary);
  letter-spacing: -0.5px;
  margin-bottom: 4px;
}

.header-text .subtitle {
  color: var(--text-secondary);
  font-size: 15px;
}

.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.editor-grid {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 24px;
  align-items: start;
}

@media (max-width: 900px) {
  .editor-grid {
    grid-template-columns: 1fr;
  }
}

.panel {
  background: var(--surface-color);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--border-color);
  overflow: hidden;
}

.work-panel {
  position: sticky;
  top: 24px;
  z-index: 10;
}

.panel-header {
  padding: 16px 20px;
  border-bottom: 1px solid var(--border-color);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.panel-header h2 {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.badge {
  background: var(--primary-light);
  color: var(--primary-color);
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 20px;
  font-weight: 600;
}

.work-panel .canvas-container {
  padding: 20px;
  min-height: 400px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background-color: #fcfcfc;
}

.settings-content {
  padding: 24px;
}

.divider {
  height: 1px;
  background: var(--border-color);
  margin: 24px 0;
}

.action-area {
  margin-top: 32px;
}

.btn-primary-large {
  width: 100%;
  padding: 16px;
  background: var(--primary-color);
  color: white;
  border: none;
  border-radius: var(--radius-md);
  font-size: 16px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all var(--transition-normal);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
}

.btn-primary-large:hover:not(:disabled) {
  background: var(--primary-hover);
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(59, 130, 246, 0.4);
}

.btn-primary-large:disabled {
  background: var(--text-tertiary);
  cursor: not-allowed;
  box-shadow: none;
  opacity: 0.7;
}

.preview-panel {
  padding: 24px;
}

.app-footer {
  text-align: center;
  padding: 40px 0;
  color: var(--text-tertiary);
  font-size: 13px;
}

/* Animations */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.loading-spinner {
  width: 20px;
  height: 20px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>