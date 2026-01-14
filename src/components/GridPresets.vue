<template>
  <div class="grid-presets">
    <div class="section-title">版式选择</div>
    <div class="preset-list">
      <label
        v-for="preset in presets"
        :key="preset.value"
        class="preset-item"
        :class="{ active: modelValue === preset.value }"
      >
        <input
          type="radio"
          :value="preset.value"
          :checked="modelValue === preset.value"
          @change="$emit('update:modelValue', preset.value)"
        />
        <span class="preset-label">{{ preset.label }}</span>
      </label>
    </div>

    <transition name="slide-down">
      <div v-if="modelValue === 'custom'" class="custom-input">
        <div class="input-group">
          <label>行数</label>
          <input
            type="number"
            min="1"
            max="20"
            :value="customRows"
            @input="$emit('update:customRows', Number(($event.target as HTMLInputElement).value))"
          />
        </div>
        <div class="input-separator">×</div>
        <div class="input-group">
          <label>列数</label>
          <input
            type="number"
            min="1"
            max="20"
            :value="customCols"
            @input="$emit('update:customCols', Number(($event.target as HTMLInputElement).value))"
          />
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
interface Preset {
  label: string
  value: string
}

const presets: Preset[] = [
  { label: '2 × 2', value: '2x2' },
  { label: '3 × 3', value: '3x3' },
  { label: '4 × 4', value: '4x4' },
  { label: '4 × 5', value: '4x5' },
  { label: '4 × 6', value: '4x6' },
  { label: '5 × 5', value: '5x5' },
  { label: '自定义', value: 'custom' }
]

defineProps<{
  modelValue: string
  customRows: number
  customCols: number
}>()

defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'update:customRows', value: number): void
  (e: 'update:customCols', value: number): void
}>()
</script>

<style scoped>
.grid-presets {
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

.preset-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
  gap: 10px;
}

.preset-item {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 10px 4px;
  background: white;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all var(--transition-fast);
  user-select: none;
}

.preset-item input {
  display: none;
}

.preset-item:hover {
  border-color: var(--primary-color);
  color: var(--primary-color);
}

.preset-item.active {
  border-color: var(--primary-color);
  background: var(--primary-light);
  color: var(--primary-color);
  font-weight: 600;
  box-shadow: 0 0 0 1px var(--primary-color);
}

.preset-label {
  font-size: 13px;
}

.custom-input {
  margin-top: 8px;
  padding: 16px;
  background: var(--bg-color);
  border-radius: var(--radius-sm);
  display: flex;
  align-items: flex-end;
  gap: 12px;
}

.input-group {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.input-group label {
  font-size: 12px;
  color: var(--text-secondary);
  font-weight: 500;
}

.input-group input {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  font-size: 14px;
  background: white;
  transition: border-color var(--transition-fast);
}

.input-group input:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px var(--primary-light);
}

.input-separator {
  padding-bottom: 8px;
  color: var(--text-tertiary);
  font-size: 14px;
}

.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.3s ease;
  max-height: 100px;
  opacity: 1;
  overflow: hidden;
}

.slide-down-enter-from,
.slide-down-leave-to {
  max-height: 0;
  opacity: 0;
  margin-top: 0;
  padding-top: 0;
  padding-bottom: 0;
}
</style>