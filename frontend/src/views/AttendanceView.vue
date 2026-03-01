<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('faceAttendance') }}</h1>
        <p class="page-subtitle">{{ t('faceAttendanceSubtitle') }}</p>
      </div>
    </div>

    <div v-if="error" class="alert alert-error">{{ error }}</div>
    <div v-if="success" class="alert alert-success">{{ success }}</div>

    <div class="card" style="max-width: 560px;">
      <div v-if="!submitted">
        <div class="camera-container" style="margin-bottom: 20px;">
          <video ref="videoRef" autoplay playsinline muted></video>
          <canvas ref="canvasRef" style="display: none;"></canvas>
          <div class="camera-overlay"></div>
        </div>
        <button class="btn btn-primary btn-lg" style="width: 100%" @click="captureAndVerify" :disabled="processing">
          <span v-if="processing" class="spinner" style="width:18px;height:18px;border-width:2px"></span>
          {{ processing ? t('verifyingFace') : t('captureVerify') }}
        </button>
      </div>
      <div v-else style="text-align: center; padding: 20px;">
        <div style="font-size: 64px; margin-bottom: 16px;">{{ attendanceResult?.status === 'ACCEPTED' ? '✅' : '❌' }}</div>
        <h3 :style="{ color: attendanceResult?.status === 'ACCEPTED' ? 'var(--accent-secondary)' : 'var(--accent-danger)' }">
          {{ attendanceResult?.status === 'ACCEPTED' ? t('attendanceRecorded') : t('faceNotRecognized') }}
        </h3>
        <p style="color: var(--text-secondary); margin: 8px 0;">{{ t('confidence') }}: {{ Math.round((attendanceResult?.confidence || 0) * 100) }}%</p>
        <p style="color: var(--text-muted); font-size: 13px;">{{ new Date(attendanceResult?.timestamp).toLocaleString('id-ID') }}</p>
        <button class="btn btn-secondary" @click="reset" style="margin-top: 20px;">{{ t('tryAgain') }}</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useI18nStore } from '../stores/i18n'
import api from '../services/api'

const authStore = useAuthStore()
const i18nStore = useI18nStore()
const t = (key) => i18nStore.t(key)

const videoRef = ref(null), canvasRef = ref(null)
const error = ref(''), success = ref(''), processing = ref(false), submitted = ref(false), attendanceResult = ref(null)
let stream = null, faceapi = null

onMounted(async () => { await startCamera() })
const startCamera = async () => {
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 480, height: 640 } }); if (videoRef.value) videoRef.value.srcObject = stream }
  catch { error.value = t('cameraAccessDenied') }
}
const stopCamera = () => { if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null } }

const captureAndVerify = async () => {
  processing.value = true; error.value = ''
  try {
    if (!faceapi) {
      faceapi = await import('face-api.js')
      await Promise.all([faceapi.nets.ssdMobilenetv1.loadFromUri('/models'), faceapi.nets.faceLandmark68Net.loadFromUri('/models'), faceapi.nets.faceRecognitionNet.loadFromUri('/models')])
    }
    const detection = await faceapi.detectSingleFace(videoRef.value).withFaceLandmarks().withFaceDescriptor()
    if (!detection) { error.value = t('noFaceDetected'); processing.value = false; return }
    const storedDescriptor = authStore.user?.faceDescriptor
    let confidence = detection.detection.score, status = 'ACCEPTED'
    if (storedDescriptor && storedDescriptor.length > 0) {
      const distance = faceapi.euclideanDistance(new Float32Array(storedDescriptor), detection.descriptor)
      confidence = Math.max(0, 1 - distance)
      if (distance > 0.6) status = 'REJECTED'
    }
    const canvas = canvasRef.value; canvas.width = videoRef.value.videoWidth; canvas.height = videoRef.value.videoHeight
    canvas.getContext('2d').drawImage(videoRef.value, 0, 0)
    const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.8))
    const formData = new FormData()
    formData.append('selfie', blob, 'attendance.jpg'); formData.append('confidence', confidence.toString()); formData.append('status', status)
    const { data } = await api.post('/attendance', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
    attendanceResult.value = data.attendance; submitted.value = true; stopCamera()
  } catch (err) { error.value = err.response?.data?.error || t('loginFailed') }
  finally { processing.value = false }
}

const reset = async () => { submitted.value = false; attendanceResult.value = null; error.value = ''; await startCamera() }
onUnmounted(() => stopCamera())
</script>
