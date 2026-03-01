<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('attendanceHistory') }}</h1>
        <p class="page-subtitle">{{ t('attendanceHistorySubtitle') }}</p>
      </div>
    </div>

    <div v-if="loading" class="loading-page"><div class="spinner"></div><span>{{ t('loading') }}</span></div>

    <div v-else>
      <div v-if="attendances.length === 0" class="empty-state">
        <div class="empty-state-icon">📋</div>
        <p class="empty-state-text">{{ t('noAttendanceRecords') }}</p>
      </div>

      <div v-else class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>{{ t('dateTime') }}</th>
              <th>{{ t('status') }}</th>
              <th>{{ t('confidence') }}</th>
              <th>{{ t('selfie') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in attendances" :key="record.id">
              <td>{{ new Date(record.timestamp).toLocaleString('id-ID') }}</td>
              <td><span class="badge" :class="`status-${record.status.toLowerCase()}`">{{ record.status }}</span></td>
              <td>{{ Math.round(record.confidence * 100) }}%</td>
              <td>
                <img
                  :src="`http://localhost:3000/uploads/${record.selfieUrl}`"
                  style="width: 48px; height: 48px; border-radius: 8px; object-fit: cover; cursor: pointer;"
                  @click="openPhoto(record)"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="pagination.totalPages > 1" style="display: flex; justify-content: center; gap: 8px; margin-top: 24px;">
        <button v-for="p in pagination.totalPages" :key="p" class="btn btn-sm"
          :class="p === pagination.page ? 'btn-primary' : 'btn-secondary'"
          @click="loadAttendance(p)">{{ p }}</button>
      </div>
    </div>

    <PhotoViewer
      :visible="viewerVisible"
      :photos="viewerPhotos"
      :label="t('selfie')"
      @close="viewerVisible = false"
    />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useI18nStore } from '../stores/i18n'
import api from '../services/api'
import PhotoViewer from '../components/PhotoViewer.vue'

const i18nStore = useI18nStore()
const t = (key) => i18nStore.t(key)

const attendances = ref([])
const loading = ref(true)
const pagination = reactive({ page: 1, totalPages: 1 })
const viewerVisible = ref(false)
const viewerPhotos = ref([])

const openPhoto = (record) => {
  viewerPhotos.value = [{ src: `http://localhost:3000/uploads/${record.selfieUrl}`, label: new Date(record.timestamp).toLocaleString('id-ID') }]
  viewerVisible.value = true
}

const loadAttendance = async (page = 1) => {
  loading.value = true
  try {
    const { data } = await api.get(`/attendance?page=${page}&limit=20`)
    attendances.value = data.data
    pagination.page = data.pagination.page
    pagination.totalPages = data.pagination.totalPages
  } catch (err) { console.error(err) }
  finally { loading.value = false }
}

onMounted(() => loadAttendance())
</script>
