<template>
  <teleport to="body">
    <div v-if="visible" class="photo-viewer-overlay" @click="handleOverlayClick">
      <div class="photo-viewer" @click.stop>
        <!-- Header -->
        <div class="pv-header">
          <h3 class="pv-title">{{ label || t('photoViewer') }}</h3>
          <div class="pv-actions">
            <button class="pv-btn" @click="zoomOut" :title="t('zoomOut')">🔍−</button>
            <span class="pv-zoom-level">{{ Math.round(zoomLevel * 100) }}%</span>
            <button class="pv-btn" @click="zoomIn" :title="t('zoomIn')">🔍+</button>
            <button class="pv-btn" @click="resetZoom" :title="t('resetZoom')">↺</button>
            <button class="pv-btn pv-btn-download" @click="downloadImage" :title="t('downloadPhoto')">
              ⬇ {{ t('download') }}
            </button>
            <button class="pv-btn pv-btn-close" @click="close">✕</button>
          </div>
        </div>

        <!-- Navigation for multiple photos -->
        <div v-if="photos.length > 1" class="pv-counter">
          {{ currentIndex + 1 }} / {{ photos.length }}
          <span v-if="currentPhoto.label" class="pv-photo-label">— {{ currentPhoto.label }}</span>
        </div>

        <!-- Image Container -->
        <div class="pv-body" ref="bodyRef">
          <button v-if="photos.length > 1" class="pv-nav pv-nav-prev" @click="prev">‹</button>

          <div class="pv-image-wrapper" :style="imageWrapperStyle"
            @mousedown="startDrag" @wheel.prevent="handleWheel">
            <img
              :src="currentPhoto.src"
              :alt="currentPhoto.label || 'Photo'"
              class="pv-image"
              :style="imageStyle"
              @load="onImageLoad"
              draggable="false"
            />
          </div>

          <button v-if="photos.length > 1" class="pv-nav pv-nav-next" @click="next">›</button>
        </div>

        <!-- Thumbnail Strip for multiple photos -->
        <div v-if="photos.length > 1" class="pv-thumbnails">
          <div
            v-for="(photo, idx) in photos"
            :key="idx"
            class="pv-thumb"
            :class="{ active: idx === currentIndex }"
            @click="currentIndex = idx; resetZoom()"
          >
            <img :src="photo.src" :alt="photo.label || `Photo ${idx + 1}`" />
            <span class="pv-thumb-label">{{ photo.label }}</span>
          </div>
        </div>
      </div>
    </div>
  </teleport>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useI18nStore } from '../stores/i18n'

const i18n = useI18nStore()
const t = (key) => i18n.t(key)

const props = defineProps({
  visible: { type: Boolean, default: false },
  // Single photo: { src, label }
  // Multiple photos: array of { src, label }
  photos: { type: Array, default: () => [] },
  label: { type: String, default: '' }
})

const emit = defineEmits(['close'])

const currentIndex = ref(0)
const zoomLevel = ref(1)
const panX = ref(0)
const panY = ref(0)
const isDragging = ref(false)
const dragStart = ref({ x: 0, y: 0 })
const bodyRef = ref(null)

const currentPhoto = computed(() => props.photos[currentIndex.value] || { src: '', label: '' })

const imageStyle = computed(() => ({
  transform: `scale(${zoomLevel.value}) translate(${panX.value / zoomLevel.value}px, ${panY.value / zoomLevel.value}px)`,
  cursor: zoomLevel.value > 1 ? 'grab' : 'default'
}))

const imageWrapperStyle = computed(() => ({
  cursor: isDragging.value ? 'grabbing' : (zoomLevel.value > 1 ? 'grab' : 'default')
}))

const close = () => {
  resetZoom()
  currentIndex.value = 0
  emit('close')
}

const handleOverlayClick = () => close()

const zoomIn = () => {
  zoomLevel.value = Math.min(zoomLevel.value + 0.25, 5)
}

const zoomOut = () => {
  zoomLevel.value = Math.max(zoomLevel.value - 0.25, 0.25)
  if (zoomLevel.value <= 1) { panX.value = 0; panY.value = 0 }
}

const resetZoom = () => {
  zoomLevel.value = 1
  panX.value = 0
  panY.value = 0
}

const handleWheel = (e) => {
  if (e.deltaY < 0) zoomIn()
  else zoomOut()
}

const prev = () => {
  currentIndex.value = (currentIndex.value - 1 + props.photos.length) % props.photos.length
  resetZoom()
}

const next = () => {
  currentIndex.value = (currentIndex.value + 1) % props.photos.length
  resetZoom()
}

const startDrag = (e) => {
  if (zoomLevel.value <= 1) return
  isDragging.value = true
  dragStart.value = { x: e.clientX - panX.value, y: e.clientY - panY.value }
  window.addEventListener('mousemove', onDrag)
  window.addEventListener('mouseup', stopDrag)
}

const onDrag = (e) => {
  if (!isDragging.value) return
  panX.value = e.clientX - dragStart.value.x
  panY.value = e.clientY - dragStart.value.y
}

const stopDrag = () => {
  isDragging.value = false
  window.removeEventListener('mousemove', onDrag)
  window.removeEventListener('mouseup', stopDrag)
}

const downloadImage = async () => {
  const photo = currentPhoto.value
  if (!photo.src) return
  try {
    const response = await fetch(photo.src)
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    const ext = photo.src.split('.').pop()?.split('?')[0] || 'jpg'
    a.download = `${photo.label || 'photo'}_${Date.now()}.${ext}`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  } catch (err) {
    // Fallback: open in new tab
    window.open(photo.src, '_blank')
  }
}

const onImageLoad = () => {
  // Could add loading state here
}

const onKeydown = (e) => {
  if (!props.visible) return
  if (e.key === 'Escape') close()
  if (e.key === 'ArrowLeft') prev()
  if (e.key === 'ArrowRight') next()
  if (e.key === '+' || e.key === '=') zoomIn()
  if (e.key === '-') zoomOut()
}

watch(() => props.visible, (val) => {
  if (val) {
    currentIndex.value = 0
    resetZoom()
  }
})

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('mousemove', onDrag)
  window.removeEventListener('mouseup', stopDrag)
})
</script>

<style scoped>
.photo-viewer-overlay {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(8px);
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.photo-viewer {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  width: 100%;
  max-width: 900px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.6);
}

.pv-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border-subtle);
  flex-shrink: 0;
}

.pv-title {
  font-size: 16px;
  font-weight: 700;
  background: var(--gradient-primary);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.pv-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.pv-btn {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
  padding: 6px 10px;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
  font-family: 'Inter', sans-serif;
  white-space: nowrap;
}

.pv-btn:hover {
  border-color: var(--accent-primary);
  color: var(--text-primary);
}

.pv-btn-download {
  background: var(--gradient-primary);
  color: white;
  border: none;
  font-weight: 600;
}

.pv-btn-download:hover {
  box-shadow: 0 0 12px rgba(108, 99, 255, 0.3);
}

.pv-btn-close {
  background: rgba(255, 71, 87, 0.15);
  color: var(--accent-danger);
  border-color: rgba(255, 71, 87, 0.3);
  font-size: 14px;
  font-weight: 700;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
}

.pv-btn-close:hover {
  background: var(--accent-danger);
  color: white;
}

.pv-zoom-level {
  font-size: 11px;
  color: var(--text-muted);
  min-width: 36px;
  text-align: center;
}

.pv-counter {
  text-align: center;
  padding: 8px;
  font-size: 12px;
  color: var(--text-muted);
  border-bottom: 1px solid var(--border-subtle);
  flex-shrink: 0;
}

.pv-photo-label {
  color: var(--text-secondary);
  font-weight: 600;
}

.pv-body {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
  min-height: 300px;
  background: var(--bg-primary);
}

.pv-image-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  overflow: hidden;
  user-select: none;
}

.pv-image {
  max-width: 100%;
  max-height: 60vh;
  object-fit: contain;
  transition: transform 0.15s ease;
  border-radius: 4px;
}

.pv-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  background: rgba(0, 0, 0, 0.5);
  color: white;
  border: none;
  font-size: 32px;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
}

.pv-nav:hover {
  background: var(--accent-primary);
}

.pv-nav-prev { left: 12px; }
.pv-nav-next { right: 12px; }

.pv-thumbnails {
  display: flex;
  gap: 8px;
  padding: 12px 16px;
  overflow-x: auto;
  border-top: 1px solid var(--border-subtle);
  flex-shrink: 0;
  background: var(--bg-secondary);
}

.pv-thumb {
  flex-shrink: 0;
  cursor: pointer;
  border: 2px solid transparent;
  border-radius: 8px;
  overflow: hidden;
  transition: all 0.2s;
  text-align: center;
}

.pv-thumb.active {
  border-color: var(--accent-primary);
  box-shadow: 0 0 8px rgba(108, 99, 255, 0.3);
}

.pv-thumb:hover {
  border-color: var(--accent-primary);
}

.pv-thumb img {
  width: 64px;
  height: 64px;
  object-fit: cover;
  display: block;
}

.pv-thumb-label {
  display: block;
  font-size: 9px;
  color: var(--text-muted);
  padding: 2px 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 64px;
}
</style>
