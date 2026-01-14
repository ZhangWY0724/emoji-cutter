<template>
  <div class="cut-settings">
    <div class="section-title">切割模式</div>
    <div class="mode-list">
      <label
        v-for="mode in modes"
        :key="mode.value"
        class="mode-item"
        :class="{ active: modelValue === mode.value }"
      >
        <input
          type="radio"
          :value="mode.value"
          :checked="modelValue === mode.value"
          @change="$emit('update:modelValue', mode.value)"
        />
        <span class="mode-icon">{{ mode.icon }}</span>
        <div class="mode-info">
          <span class="mode-label">{{ mode.label }}</span>
          <span class="mode-desc">{{ mode.description }}</span>
        </div>
        <div class="radio-indicator"></div>
      </label>
    </div>

    <transition name="fade">
      <div v-if="modelValue === 'transparent'" class="settings-box">
        <div class="option-row">
          <label>背景色</label>
          <div class="color-picker-wrapper">
            <input type="color" :value="bgColor" @input="$emit('update:bgColor', ($event.target as HTMLInputElement).value)" />
            <span class="color-value">{{ bgColor }}</span>
          </div>
        </div>
        <div class="option-row">
          <label>容差值 <span class="value-badge">{{ tolerance }}</span></label>
          <input
            type="range"
            min="0"
            max="100"
            :value="tolerance"
            class="custom-range"
            @input="$emit('update:tolerance', Number(($event.target as HTMLInputElement).value))"
          />
        </div>
      </div>
    </transition>



    <div class="divider"></div>

    <div class="settings-box">
      <div class="option-row">
        <label>
          <span>调整输出尺寸</span>
          <div class="switch">
            <input
              type="checkbox"
              :checked="resizeOutput"
              @change="$emit('update:resizeOutput', ($event.target as HTMLInputElement).checked)"
            />
            <span class="slider round"></span>
          </div>
        </label>
      </div>

      <transition name="fade">
        <div v-if="resizeOutput" class="resize-inputs">
           <div class="input-group">
            <label>宽 (px)</label>
            <input
              type="number"
              min="16"
              max="1024"
              :value="outputWidth"
              @input="$emit('update:outputWidth', Number(($event.target as HTMLInputElement).value))"
            />
          </div>
          <div class="input-separator">×</div>
          <div class="input-group">
            <label>高 (px)</label>
            <input
              type="number"
              min="16"
              max="1024"
              :value="outputHeight"
              @input="$emit('update:outputHeight', Number(($event.target as HTMLInputElement).value))"
            />
          </div>
        </div>
      </transition>
    </div>

    <div class="divider"></div>

    <div class="settings-box">
      <div class="option-row">
        <label>导出格式</label>
        <div class="format-select">
          <button
            v-for="fmt in formats"
            :key="fmt.value"
            class="format-btn"
            :class="{ active: outputFormat === fmt.value }"
            @click="$emit('update:outputFormat', fmt.value)"
          >
            {{ fmt.label }}
          </button>
        </div>
      </div>
      <p class="format-hint" v-if="outputFormat === 'jpeg'">JPG 格式不支持透明背景</p>
    </div>

    <div class="divider"></div>

    <div class="settings-box">
      <div class="section-title" style="margin-bottom: 8px;">页边距 (px)</div>
      <div class="margin-inputs">
        <div class="margin-row">
          <div class="input-group">
            <label>上</label>
            <input
              type="number"
              min="0"
              :value="marginTop"
              @input="$emit('update:marginTop', Number(($event.target as HTMLInputElement).value))"
            />
          </div>
          <div class="input-group">
            <label>下</label>
            <input
              type="number"
              min="0"
              :value="marginBottom"
              @input="$emit('update:marginBottom', Number(($event.target as HTMLInputElement).value))"
            />
          </div>
        </div>
        <div class="margin-row">
          <div class="input-group">
            <label>左</label>
            <input
              type="number"
              min="0"
              :value="marginLeft"
              @input="$emit('update:marginLeft', Number(($event.target as HTMLInputElement).value))"
            />
          </div>
          <div class="input-group">
            <label>右</label>
            <input
              type="number"
              min="0"
              :value="marginRight"
              @input="$emit('update:marginRight', Number(($event.target as HTMLInputElement).value))"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Mode {
  label: string
  value: string
  icon: string
  description: string
}

const modes: Mode[] = [
  { label: '原样切图', value: 'normal', icon: '📋', description: '按网格直接切割，保留背景' },
  { label: '透明背景', value: 'transparent', icon: '🔲', description: '去除背景色，生成透明PNG' },
  { label: '自由裁剪', value: 'crop', icon: '✂️', description: '手动框选任意区域进行裁剪' }
]

const formats = [
  { label: 'PNG', value: 'png' },
  { label: 'JPG', value: 'jpeg' },
  { label: 'WebP', value: 'webp' }
]

defineProps<{
  modelValue: string
  bgColor: string
  tolerance: number
  resizeOutput: boolean
  outputWidth: number
  outputHeight: number
  outputFormat: string
  marginTop: number
  marginBottom: number
  marginLeft: number
  marginRight: number
}>()

defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'update:bgColor', value: string): void
  (e: 'update:tolerance', value: number): void
  (e: 'update:resizeOutput', value: boolean): void
  (e: 'update:outputWidth', value: number): void
  (e: 'update:outputHeight', value: number): void
  (e: 'update:outputFormat', value: string): void
  (e: 'update:marginTop', value: number): void
  (e: 'update:marginBottom', value: number): void
  (e: 'update:marginLeft', value: number): void
  (e: 'update:marginRight', value: number): void
}>()
</script>

<style scoped>
.cut-settings {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
  margin-bottom: 4px;
}

.mode-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.mode-item {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition-fast);
  background: white;
  position: relative;
}

.mode-item input {
  display: none;
}

.mode-item:hover {
  border-color: var(--primary-color);
  background-color: #f8fafc;
}

.mode-item.active {
  border-color: var(--primary-color);
  background-color: var(--primary-light);
  box-shadow: 0 0 0 1px var(--primary-color);
}

.mode-icon {
  font-size: 24px;
  margin-right: 12px;
}

.mode-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.mode-label {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.mode-desc {
  font-size: 12px;
  color: var(--text-tertiary);
  margin-top: 2px;
}

.mode-item.active .mode-label {
  color: var(--primary-color);
}

.radio-indicator {
  width: 16px;
  height: 16px;
  border: 2px solid var(--border-color);
  border-radius: 50%;
  margin-left: 12px;
  position: relative;
}

.mode-item.active .radio-indicator {
  border-color: var(--primary-color);
  background: var(--primary-color);
}

.mode-item.active .radio-indicator::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 6px;
  height: 6px;
  background: white;
  border-radius: 50%;
}

.settings-box {
  margin-top: 8px;
  padding: 16px;
  background: var(--bg-color);
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-color);
}

.option-row {
  margin-bottom: 12px;
}

.option-row:last-child {
  margin-bottom: 0;
}

.option-row label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 500;
  margin-bottom: 8px;
}

.value-badge {
  background: white;
  border: 1px solid var(--border-color);
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 12px;
  font-family: monospace;
}

.color-picker-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
  background: white;
  padding: 4px 8px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
}

input[type='color'] {
  width: 24px;
  height: 24px;
  border: none;
  background: none;
  cursor: pointer;
  padding: 0;
}

.color-value {
  font-size: 13px;
  color: var(--text-secondary);
  font-family: monospace;
}

/* Custom Range Input */
.custom-range {
  -webkit-appearance: none;
  width: 100%;
  height: 6px;
  background: var(--border-color);
  border-radius: 3px;
  outline: none;
}

.custom-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 16px;
  height: 16px;
  background: white;
  border: 2px solid var(--primary-color);
  border-radius: 50%;
  cursor: pointer;
  transition: transform 0.1s;
}

.custom-range::-webkit-slider-thumb:hover {
  transform: scale(1.2);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* Switch Styles */
.switch {
  position: relative;
  display: inline-block;
  width: 40px;
  height: 20px;
}

.switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #ccc;
  transition: .4s;
  border-radius: 34px;
}

.slider:before {
  position: absolute;
  content: "";
  height: 16px;
  width: 16px;
  left: 2px;
  bottom: 2px;
  background-color: white;
  transition: .4s;
  border-radius: 50%;
}

input:checked + .slider {
  background-color: var(--primary-color);
}

input:checked + .slider:before {
  transform: translateX(20px);
}

.resize-inputs {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px dashed var(--border-color);
}

.input-separator {
  padding-bottom: 8px;
  color: var(--text-tertiary);
  font-size: 14px;
}

.input-group {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.input-group label {
  font-size: 11px;
  margin: 0;
}

.input-group input {
  width: 100%;
  padding: 6px 8px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  font-size: 13px;
}

.input-group input:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px var(--primary-light);
}

.margin-inputs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px 12px;
}

.margin-row {
  display: contents; /* This effectively removes the row wrapper div from layout */
}

.format-select {
  display: flex;
  gap: 8px;
}

.format-btn {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  background: white;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.format-btn:hover {
  border-color: var(--primary-color);
  color: var(--text-primary);
}

.format-btn.active {
  background: var(--primary-light);
  border-color: var(--primary-color);
  color: var(--primary-color);
}

.format-hint {
  margin: 8px 0 0 0;
  font-size: 12px;
  color: var(--text-tertiary);
}
</style>