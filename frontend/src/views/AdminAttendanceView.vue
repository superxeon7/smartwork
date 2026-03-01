<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('attendanceMonitor') }}</h1>
        <p class="page-subtitle">{{ t('attendanceMonitorSubtitle') }}</p>
      </div>
    </div>

    <!-- Filters -->
    <div class="card" style="margin-bottom: 24px;">
      <div style="display: flex; gap: 12px; flex-wrap: wrap; align-items: flex-end;">
        <div class="form-group" style="margin-bottom: 0; flex: 1; min-width: 200px;">
          <label class="form-label">{{ t('date') }}</label>
          <input v-model="filters.date" type="date" class="form-input" />
        </div>
        <div class="form-group" style="margin-bottom: 0; flex: 1; min-width: 200px;">
          <label class="form-label">{{ t('user') }}</label>
          <select v-model="filters.userId" class="form-select">
            <option value="">{{ t('allUsers') }}</option>
            <option v-for="u in users" :key="u.id" :value="u.id">{{ u.name }}</option>
          </select>
        </div>
        <div class="form-group" style="margin-bottom: 0; flex: 1; min-width: 150px;">
          <label class="form-label">{{ t('status') }}</label>
          <select v-model="filters.status" class="form-select">
            <option value="">{{ t('all') }}</option>
            <option value="ACCEPTED">Accepted</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
        <button class="btn btn-primary" @click="loadAttendance">{{ t('filter') }}</button>
      </div>
    </div>

    <div v-if="loading" class="loading-page"><div class="spinner"></div><span>{{ t('loading') }}</span></div>

    <div v-else>
      <div v-if="attendances.length === 0" class="empty-state">
        <div class="empty-state-icon">🔍</div>
        <p class="empty-state-text">{{ t('noAttendanceFound') }}</p>
      </div>

      <div v-else class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>{{ t('employee') }}</th>
              <th>{{ t('dateTime') }}</th>
              <th>{{ t('status') }}</th>
              <th>{{ t('confidence') }}</th>
              <th>{{ t('selfie') }}</th>
              <th>{{ t('actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in attendances" :key="record.id">
              <td>
                <div style="display: flex; align-items: center; gap: 10px;">
                  <div style="width: 32px; height: 32px; border-radius: 50%; background: var(--gradient-primary); display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; color: white;">{{ record.user?.name?.charAt(0) }}</div>
                  <div><div style="font-weight: 600; font-size: 13px;">{{ record.user?.name }}</div><div style="font-size: 11px; color: var(--text-muted);">{{ record.user?.email }}</div></div>
                </div>
              </td>
              <td>{{ new Date(record.timestamp).toLocaleString('id-ID') }}</td>
              <td><span class="badge" :class="`status-${record.status.toLowerCase()}`">{{ record.status }}</span></td>
              <td>
                <span :style="{ color: record.confidence > 0.8 ? 'var(--accent-secondary)' : record.confidence > 0.5 ? 'var(--accent-warning)' : 'var(--accent-danger)' }">
                  {{ Math.round(record.confidence * 100) }}%
                </span>
              </td>
              <td>
                <img :src="`http://localhost:3000/uploads/${record.selfieUrl}`"
                  style="width: 48px; height: 48px; border-radius: 8px; object-fit: cover; cursor: pointer;"
                  @click="openSelfie(record)" />
              </td>
              <td>
                <button class="btn btn-sm btn-secondary" @click="openCompare(record)">{{ t('compare') }}</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="pagination.totalPages > 1" style="display: flex; justify-content: center; gap: 8px; margin-top: 24px;">
        <button v-for="p in pagination.totalPages" :key="p" class="btn btn-sm" :class="p === pagination.page ? 'btn-primary' : 'btn-secondary'" @click="loadAttendance(p)">{{ p }}</button>
      </div>
    </div>

    <!-- Photo Compare Modal -->
    <div v-if="selectedRecord" class="modal-overlay" @click="selectedRecord = null">
      <div class="modal" @click.stop style="max-width: 700px;">
        <h3 class="modal-title">{{ t('photoVerification') }} — {{ selectedRecord.user?.name }}</h3>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
          <div>
            <p style="color: var(--text-secondary); font-size: 12px; margin-bottom: 8px; text-transform: uppercase; font-weight: 700;">{{ t('attendanceSelfie') }}</p>
            <img :src="`http://localhost:3000/uploads/${selectedRecord.selfieUrl}`" style="width: 100%; border-radius: 12px; cursor: pointer;" @click="openSelfie(selectedRecord)" />
            <p style="color: var(--text-muted); font-size: 12px; margin-top: 8px;">{{ new Date(selectedRecord.timestamp).toLocaleString('id-ID') }}</p>
          </div>
          <div>
            <p style="color: var(--text-secondary); font-size: 12px; margin-bottom: 8px; text-transform: uppercase; font-weight: 700;">{{ t('registrationPhoto') }}</p>
            <div v-if="selectedUserPhotos.length > 0">
              <img v-for="(photo, idx) in selectedUserPhotos" :key="photo.id"
                :src="`http://localhost:3000/uploads/${photo.filePath}`"
                style="width: 100%; border-radius: 12px; margin-bottom: 8px; cursor: pointer;"
                @click="openRegPhotos(idx)" />
            </div>
            <div v-else style="padding: 40px; text-align: center; color: var(--text-muted); background: var(--bg-secondary); border-radius: 12px;">{{ t('noRegistrationPhotos') }}</div>
          </div>
        </div>
        <div style="margin-top: 16px; padding: 12px; background: var(--bg-secondary); border-radius: 8px; display: flex; justify-content: space-between;">
          <span style="color: var(--text-secondary); font-size: 13px;">{{ t('confidenceScore') }}</span>
          <span :style="{ fontWeight: 700, color: selectedRecord.confidence > 0.8 ? 'var(--accent-secondary)' : 'var(--accent-danger)' }">{{ Math.round(selectedRecord.confidence * 100) }}%</span>
        </div>
        <button class="btn btn-secondary" @click="selectedRecord = null" style="margin-top: 16px; width: 100%;">{{ t('close') }}</button>
      </div>
    </div>

    <!-- PhotoViewer for selfie -->
    <PhotoViewer :visible="viewerVisible" :photos="viewerPhotos" :label="viewerLabel" @close="viewerVisible = false" />
  </div>
</template>

<script setup>
import { ref, reactive, watch, onMounted } from 'vue'
import { useI18nStore } from '../stores/i18n'
import api from '../services/api'
import PhotoViewer from '../components/PhotoViewer.vue'

const i18nStore = useI18nStore()
const t = (key) => i18nStore.t(key)

const attendances = ref([]), users = ref([]), loading = ref(true)
const selectedRecord = ref(null), selectedUserPhotos = ref([])
const pagination = reactive({ page: 1, totalPages: 1 })
const filters = reactive({ date: '', userId: '', status: '' })
const viewerVisible = ref(false), viewerPhotos = ref([]), viewerLabel = ref('')

const openSelfie = (record) => {
  viewerPhotos.value = [{ src: `http://localhost:3000/uploads/${record.selfieUrl}`, label: `${t('attendanceSelfie')} — ${record.user?.name}` }]
  viewerLabel.value = t('attendanceSelfie')
  viewerVisible.value = true
}

const openRegPhotos = (startIdx = 0) => {
  viewerPhotos.value = selectedUserPhotos.value.map(p => ({
    src: `http://localhost:3000/uploads/${p.filePath}`,
    label: p.type
  }))
  viewerLabel.value = t('registrationPhoto')
  viewerVisible.value = true
}

const loadAttendance = async (page = 1) => {
  loading.value = true
  try {
    let url = `/attendance/all?page=${page}&limit=20`
    if (filters.date) url += `&date=${filters.date}`
    if (filters.userId) url += `&userId=${filters.userId}`
    if (filters.status) url += `&status=${filters.status}`
    const { data } = await api.get(url)
    attendances.value = data.data
    pagination.page = data.pagination.page
    pagination.totalPages = data.pagination.totalPages
  } catch {} finally { loading.value = false }
}

watch(selectedRecord, async (record) => {
  if (record) {
    try { const { data } = await api.get(`/users/${record.userId}`); selectedUserPhotos.value = data.photos?.filter(p => p.type.includes('FACE')) || [] }
    catch { selectedUserPhotos.value = [] }
  }
})

onMounted(async () => {
  try { const { data } = await api.get('/users'); users.value = data } catch {}
  await loadAttendance()
})
</script>
