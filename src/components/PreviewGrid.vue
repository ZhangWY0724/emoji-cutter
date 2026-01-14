<template>
  <div class="preview-grid">
    <div class="header-row">
      <h3>切割结果 ({{ results.length }})</h3>
      <div class="selection-info" v-if="selectedIndices.length > 0">
        已选 {{ selectedIndices.length }} 项
      </div>
    </div>

    <div v-if="results.length === 0" class="empty-state">
      <div class="empty-icon">🖼️</div>
      <p>暂无切割结果</p>
    </div>

    <div v-else class="grid-container" :style="gridStyle">
      <div
        v-for="result in results"
        :key="result.index"
        class="grid-item"
        :class="{ selected: selectedIndices.includes(result.index) }"
        @click="toggleSelect(result.index)"
      >
        <img :src="result.dataUrl" alt="" loading="lazy" />
        <div class="item-overlay">
          <div class="check-circle">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
        </div>
        <div class="item-index">{{ result.index + 1 }}</div>
      </div>
    </div>

    <div v-if="results.length > 0" class="actions-bar">
      <div class="left-actions">
        <button class="btn btn-secondary" @click="selectAll">全选</button>
        <button class="btn btn-text" @click="clearSelect" :disabled="selectedIndices.length === 0">取消</button>
      </div>
      <div class="right-actions">
        <button class="btn btn-success" @click="$emit('downloadSelected')" :disabled="selectedIndices.length === 0">
          下载选中
        </button>
        <button class="btn btn-primary" @click="$emit('downloadAll')">
          全部下载 (.zip)
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { CutResult } from '../utils/canvasHelper'

const props = defineProps<{
  results: CutResult[]
  cols: number
}>()

// 使用 defineModel 简化 v-model 绑定，确保响应式正常工作
const selectedIndices = defineModel<number[]>('selectedIndices', { required: true, default: () => [] })

defineEmits<{
  (e: 'downloadSelected'): void
  (e: 'downloadAll'): void
}>()

const gridStyle = computed(() => ({
  gridTemplateColumns: `repeat(${props.cols}, 1fr)`
}))

function toggleSelect(index: number) {
  const current = [...selectedIndices.value]
  const pos = current.indexOf(index)
  if (pos > -1) {
    current.splice(pos, 1)
  } else {
    current.push(index)
  }
  selectedIndices.value = current
}

function selectAll() {
  selectedIndices.value = props.results.map((r) => r.index)
}

function clearSelect() {
  selectedIndices.value = []
}
</script>

<style scoped>
.preview-grid {
  display: flex;
  flex-direction: column;
}

.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

h3 {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0;
}

.selection-info {
  font-size: 13px;
  color: var(--primary-color);
  background: var(--primary-light);
  padding: 4px 12px;
  border-radius: 20px;
  font-weight: 500;
}

.empty-state {
  padding: 60px;
  text-align: center;
  color: var(--text-tertiary);
  background: var(--bg-color);
  border-radius: var(--radius-md);
  border: 2px dashed var(--border-color);
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.grid-container {
  display: grid;
  gap: 16px;
  margin-bottom: 24px;
}

.grid-item {
  position: relative;
  aspect-ratio: 1;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  overflow: hidden;
  cursor: pointer;
  transition: all var(--transition-fast);
  background: repeating-conic-gradient(#f8fafc 0% 25%, #ffffff 0% 50%) 50% / 20px 20px;
  box-shadow: var(--shadow-sm);
}

.grid-item img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  transition: transform var(--transition-normal);
  padding: 8px; /* Give some breathing room */
}

.grid-item:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
  border-color: var(--primary-color);
}

.grid-item.selected {
  border-color: var(--primary-color);
  box-shadow: 0 0 0 2px var(--primary-color);
}

.grid-item.selected img {
  transform: scale(0.9);
}

.item-overlay {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  background: rgba(59, 130, 246, 0.1);
  opacity: 0;
  transition: opacity var(--transition-fast);
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none; /* 防止遮挡点击 */
}

.grid-item.selected .item-overlay {
  opacity: 1;
}

.check-circle {
  width: 32px;
  height: 32px;
  background: var(--primary-color);
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transform: scale(0);
  transition: transform var(--transition-fast);
}

.grid-item.selected .check-circle {
  transform: scale(1);
}

.item-index {
  position: absolute;
  top: 8px;
  left: 8px;
  background: rgba(0, 0, 0, 0.6);
  color: white;
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 4px;
  backdrop-filter: blur(2px);
}

.actions-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 20px;
  border-top: 1px solid var(--border-color);
  flex-wrap: wrap;
  gap: 16px;
}

.left-actions, .right-actions {
  display: flex;
  gap: 12px;
}

.btn {
  padding: 10px 20px;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 14px;
  font-weight: 500;
  transition: all var(--transition-fast);
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-text {
  background: transparent;
  color: var(--text-secondary);
}

.btn-text:hover:not(:disabled) {
  background: var(--bg-color);
  color: var(--text-primary);
}

.btn-secondary {
  background: white;
  border: 1px solid var(--border-color);
  color: var(--text-primary);
}

.btn-secondary:hover:not(:disabled) {
  border-color: var(--text-tertiary);
  background: var(--bg-color);
}

.btn-primary {
  background: var(--primary-color);
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: var(--primary-hover);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
}

.btn-success {
  background: var(--success-color);
  color: white;
}

.btn-success:hover:not(:disabled) {
  background: var(--success-hover);
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
}
</style>
