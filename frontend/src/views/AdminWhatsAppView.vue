<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('whatsappPairing') }}</h1>
        <p class="page-subtitle">{{ t('whatsappPairingSubtitle') }}</p>
      </div>
    </div>

    <div class="wa-status-card">
      <!-- Loading -->
      <div v-if="!status" class="wa-center">
        <div class="spinner"></div>
        <p>{{ t('waLoading') }}</p>
      </div>

      <!-- Connected -->
      <div v-else-if="status.isReady" class="wa-center">
        <div style="font-size: 72px; margin-bottom: 16px;">📱</div>
        <h2 style="color: var(--accent-secondary); margin-bottom: 8px;">{{ t('waConnected') }}</h2>
        <p style="color: var(--text-secondary);">WhatsApp siap mengirim OTP</p>
        <div class="wa-indicator connected">
          <span class="dot green"></span> Connected
        </div>
      </div>

      <!-- QR Code to scan -->
      <div v-else-if="status.qrCode" class="wa-center">
        <h3 style="margin-bottom: 16px; color: var(--text-primary);">{{ t('scanQR') }}</h3>
        <div class="qr-container">
          <img :src="status.qrCode" alt="WhatsApp QR Code" style="width: 280px; height: 280px; border-radius: 12px;" />
        </div>
        <p style="color: var(--text-muted); font-size: 13px; margin-top: 16px;">
          WhatsApp → ⋮ Menu → Linked Devices → Link a Device
        </p>
        <div class="wa-indicator pending">
          <span class="dot yellow"></span> Waiting for scan...
        </div>
      </div>

      <!-- Not connected, no QR yet -->
      <div v-else class="wa-center">
        <div style="font-size: 72px; margin-bottom: 16px;">📱</div>
        <h3 style="color: var(--text-secondary);">{{ status.status }}</h3>
        <p style="color: var(--text-muted); font-size: 13px;">{{ t('waDisconnected') }}</p>
      </div>
    </div>

    <div class="info-card">
      <h4>ℹ️ Cara Pairing WhatsApp</h4>
      <ol>
        <li>Buka <strong>WhatsApp</strong> di HP Anda</li>
        <li>Ketuk <strong>⋮ Menu</strong> (3 titik) → <strong>Linked Devices</strong></li>
        <li>Ketuk <strong>Link a Device</strong></li>
        <li>Scan QR code di atas</li>
      </ol>
      <p style="color: var(--text-muted); font-size: 12px; margin-top: 12px;">
        ⚠️ Gunakan nomor WhatsApp perusahaan yang akan mengirim OTP ke karyawan.
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useI18nStore } from '../stores/i18n'
import api from '../services/api'

const i18nStore = useI18nStore()
const t = (key) => i18nStore.t(key)

const status = ref(null)
let pollInterval = null

const checkStatus = async () => {
  try {
    const { data } = await api.get('/whatsapp/status')
    status.value = data
  } catch {}
}

onMounted(() => {
  checkStatus()
  pollInterval = setInterval(checkStatus, 3000) // Poll every 3s for QR updates
})

onUnmounted(() => {
  if (pollInterval) clearInterval(pollInterval)
})
</script>

<style scoped>
.wa-status-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: 16px;
  padding: 48px 32px;
  margin-bottom: 24px;
}
.wa-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}
.qr-container {
  background: white;
  padding: 16px;
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}
.wa-indicator {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 20px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 600;
  margin-top: 16px;
}
.wa-indicator.connected { background: rgba(46, 204, 113, 0.1); color: #2ecc71; border: 1px solid rgba(46, 204, 113, 0.3); }
.wa-indicator.pending { background: rgba(241, 196, 15, 0.1); color: #f1c40f; border: 1px solid rgba(241, 196, 15, 0.3); }
.dot {
  width: 8px; height: 8px; border-radius: 50%; display: inline-block;
}
.dot.green { background: #2ecc71; box-shadow: 0 0 8px rgba(46, 204, 113, 0.5); }
.dot.yellow { background: #f1c40f; animation: pulse 1.5s infinite; }
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}
.info-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: 24px;
}
.info-card h4 { margin-bottom: 12px; color: var(--text-primary); }
.info-card ol { padding-left: 20px; color: var(--text-secondary); line-height: 2; }
.info-card li { font-size: 14px; }
</style>
