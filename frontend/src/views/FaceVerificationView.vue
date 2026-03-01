<template>
  <div class="auth-page">
    <div class="auth-card" style="max-width: 600px">
      <h1 class="auth-title">{{ t('faceVerification') }}</h1>
      <p class="auth-subtitle">{{ t('faceVerificationSubtitle') }}</p>

      <div v-if="error" class="alert alert-error">{{ error }}</div>
      <div v-if="success" class="alert alert-success">{{ success }}</div>

      <!-- Step 1: Photo Uploads -->
      <div v-if="step === 1">
        <h3 style="color: var(--text-primary); margin-bottom: 16px;">{{ t('step1Title') }}</h3>
        <div v-if="authStore.user?.gender === 'FEMALE' && authStore.user?.wearsHijab" class="form-group">
          <label class="form-label">📸 {{ t('facePhotoHijab') }}</label>
          <input type="file" accept="image/*" class="form-input" @change="e => handleFile(e, 'FACE_HIJAB')" />
          <img v-if="previews.FACE_HIJAB" :src="previews.FACE_HIJAB" class="photo-preview" />
        </div>
        <div v-if="authStore.user?.gender === 'FEMALE' && authStore.user?.wearsHijab" class="form-group">
          <label class="form-label">📸 {{ t('facePhotoNoHijab') }}</label>
          <input type="file" accept="image/*" class="form-input" @change="e => handleFile(e, 'FACE_NO_HIJAB')" />
          <img v-if="previews.FACE_NO_HIJAB" :src="previews.FACE_NO_HIJAB" class="photo-preview" />
        </div>
        <div v-if="!(authStore.user?.gender === 'FEMALE' && authStore.user?.wearsHijab)" class="form-group">
          <label class="form-label">📸 {{ t('facePhoto') }}</label>
          <input type="file" accept="image/*" class="form-input" @change="e => handleFile(e, 'FACE')" />
          <img v-if="previews.FACE" :src="previews.FACE" class="photo-preview" />
        </div>
        <div class="form-group">
          <label class="form-label">📸 {{ t('halfBodyPhoto') }}</label>
          <input type="file" accept="image/*" class="form-input" @change="e => handleFile(e, 'HALF_BODY')" />
          <img v-if="previews.HALF_BODY" :src="previews.HALF_BODY" class="photo-preview" />
        </div>
        <div class="form-group">
          <label class="form-label">📸 {{ t('fullBodyPhoto') }}</label>
          <input type="file" accept="image/*" class="form-input" @change="e => handleFile(e, 'FULL_BODY')" />
          <img v-if="previews.FULL_BODY" :src="previews.FULL_BODY" class="photo-preview" />
        </div>
        <button class="btn btn-primary btn-lg" style="width: 100%" @click="goToStep2" :disabled="!canProceed">
          {{ t('proceedToFaceScan') }}
        </button>
      </div>

      <!-- Step 2: Face Scan -->
      <div v-if="step === 2">
        <h3 style="color: var(--text-primary); margin-bottom: 16px;">{{ t('step2Title') }}</h3>
        <p style="color: var(--text-secondary); margin-bottom: 20px; font-size: 14px;">{{ t('step2Subtitle') }}</p>
        <div class="camera-container">
          <video ref="videoRef" autoplay playsinline muted></video>
          <div class="camera-overlay"></div>
        </div>
        <div style="display: flex; gap: 12px; margin-top: 20px;">
          <button class="btn btn-secondary" @click="step = 1" style="flex:1">← {{ t('back') }}</button>
          <button class="btn btn-primary" @click="scanFace" :disabled="scanning" style="flex:2">
            <span v-if="scanning" class="spinner" style="width:18px;height:18px;border-width:2px"></span>
            {{ scanning ? t('scanning') : t('scanFace') }}
          </button>
        </div>
        <div v-if="faceDetected" class="alert alert-success" style="margin-top: 16px;">
          {{ t('faceDetected') }} {{ faceConfidence }}%
        </div>
      </div>

      <!-- Step 3: Submit -->
      <div v-if="step === 3">
        <div style="text-align: center; padding: 20px;">
          <div style="font-size: 64px; margin-bottom: 16px;">✅</div>
          <h3 style="color: var(--accent-secondary); margin-bottom: 8px;">{{ t('faceScanSuccess') }}</h3>
          <p style="color: var(--text-secondary); margin-bottom: 24px;">{{ t('uploadingVerification') }}</p>
          <button class="btn btn-primary btn-lg" @click="submitVerification" :disabled="submitting" style="width: 100%">
            <span v-if="submitting" class="spinner" style="width:18px;height:18px;border-width:2px"></span>
            {{ submitting ? t('submitting') : t('completeVerification') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useI18nStore } from '../stores/i18n'
import api from '../services/api'

const router = useRouter()
const authStore = useAuthStore()
const i18nStore = useI18nStore()
const t = (key) => i18nStore.t(key)

const step = ref(1)
const error = ref('')
const success = ref('')
const scanning = ref(false)
const submitting = ref(false)
const faceDetected = ref(false)
const faceConfidence = ref(0)
const videoRef = ref(null)
const faceDescriptor = ref(null)
const files = reactive({})
const previews = reactive({})
let stream = null
let faceapi = null

const handleFile = (event, type) => {
  const file = event.target.files[0]
  if (file) { files[type] = file; previews[type] = URL.createObjectURL(file) }
}

const canProceed = computed(() => {
  const user = authStore.user
  if (user?.gender === 'FEMALE' && user?.wearsHijab) {
    return files.FACE_HIJAB && files.FACE_NO_HIJAB && files.HALF_BODY && files.FULL_BODY
  }
  return files.FACE && files.HALF_BODY && files.FULL_BODY
})

const goToStep2 = async () => {
  step.value = 2
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 480, height: 640 } })
    if (videoRef.value) videoRef.value.srcObject = stream
  } catch { error.value = t('cameraAccessDenied') }
}

const stopCamera = () => { if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null } }

const scanFace = async () => {
  scanning.value = true; error.value = ''
  try {
    if (!faceapi) {
      faceapi = await import('face-api.js')
      await Promise.all([
        faceapi.nets.ssdMobilenetv1.loadFromUri('/models'),
        faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
        faceapi.nets.faceRecognitionNet.loadFromUri('/models')
      ])
    }
    const detection = await faceapi.detectSingleFace(videoRef.value).withFaceLandmarks().withFaceDescriptor()
    if (detection) {
      faceDescriptor.value = Array.from(detection.descriptor)
      faceDetected.value = true
      faceConfidence.value = Math.round(detection.detection.score * 100)
      step.value = 3; stopCamera()
    } else { error.value = t('noFaceDetected') }
  } catch { error.value = t('faceScanFailed') }
  finally { scanning.value = false }
}

const submitVerification = async () => {
  submitting.value = true; error.value = ''
  try {
    const formData = new FormData()
    const photoTypes = []
    const user = authStore.user
    if (user?.gender === 'FEMALE' && user?.wearsHijab) {
      formData.append('photos', files.FACE_HIJAB); photoTypes.push('FACE_HIJAB')
      formData.append('photos', files.FACE_NO_HIJAB); photoTypes.push('FACE_NO_HIJAB')
    } else { formData.append('photos', files.FACE); photoTypes.push('FACE') }
    formData.append('photos', files.HALF_BODY); photoTypes.push('HALF_BODY')
    formData.append('photos', files.FULL_BODY); photoTypes.push('FULL_BODY')
    formData.append('photoTypes', JSON.stringify(photoTypes))
    formData.append('faceDescriptor', JSON.stringify(faceDescriptor.value))
    await api.post('/users/face-verification', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
    await authStore.checkAuth()
    success.value = t('verificationComplete')
    setTimeout(() => router.push('/'), 1500)
  } catch (err) { error.value = err.response?.data?.error || t('verificationFailed') }
  finally { submitting.value = false }
}

onUnmounted(() => stopCamera())
</script>

<style scoped>
.photo-preview { width: 120px; height: 120px; object-fit: cover; border-radius: var(--radius-sm); margin-top: 8px; border: 2px solid var(--border-color); }
</style>
