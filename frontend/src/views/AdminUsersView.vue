<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('userManagement') }}</h1>
        <p class="page-subtitle">{{ t('userManagementSubtitle') }}</p>
      </div>
      <button class="btn btn-primary" @click="showCreateModal = true" id="create-user-btn">{{ t('createNewUser') }}</button>
    </div>

    <div v-if="loading" class="loading-page"><div class="spinner"></div><span>{{ t('loading') }}</span></div>

    <div v-else>
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>{{ t('name') }}</th>
              <th>{{ t('email') }}</th>
              <th>{{ t('gender') }}</th>
              <th>{{ t('role') }}</th>
              <th>{{ t('faceVerified') }}</th>
              <th>{{ t('joined') }}</th>
              <th>{{ t('actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in users" :key="user.id">
              <td>
                <div style="display: flex; align-items: center; gap: 10px;">
                  <div style="width: 32px; height: 32px; border-radius: 50%; background: var(--gradient-primary); display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; color: white;">{{ user.name.charAt(0) }}</div>
                  <span style="font-weight: 600;">{{ user.name }}</span>
                </div>
              </td>
              <td>{{ user.email }}</td>
              <td>{{ user.gender }}</td>
              <td><span class="badge" :class="user.role === 'ADMIN' ? 'badge-primary' : 'badge-info'">{{ user.role }}</span></td>
              <td><span class="badge" :class="user.faceVerified ? 'badge-success' : 'badge-danger'">{{ user.faceVerified ? t('verified') : t('notVerified') }}</span></td>
              <td>{{ new Date(user.createdAt).toLocaleDateString('id-ID') }}</td>
              <td><button class="btn btn-sm btn-secondary" @click="viewUser(user.id)">{{ t('view') }}</button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Create User Modal -->
    <div v-if="showCreateModal" class="modal-overlay" @click="showCreateModal = false">
      <div class="modal" @click.stop>
        <h3 class="modal-title">{{ t('createUser') }}</h3>
        <div v-if="createError" class="alert alert-error">{{ createError }}</div>

        <!-- Success state showing temp password -->
        <div v-if="createdResult" style="text-align: center;">
          <div style="font-size: 48px; margin-bottom: 12px;">✅</div>
          <h3 style="color: var(--accent-secondary); margin-bottom: 8px;">{{ t('userCreated') }}</h3>
          <p style="color: var(--text-secondary); font-size: 14px; margin-bottom: 16px;">{{ createdResult.message }}</p>
          <div style="background: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: 8px; padding: 16px; text-align: left; margin-bottom: 16px;">
            <div class="detail-row"><span class="detail-label">{{ t('email') }}</span><span>{{ createdResult.user.email }}</span></div>
            <div class="detail-row" style="border-bottom: none;">
              <span class="detail-label">{{ t('tempPasswordLabel') }}</span>
              <div style="display: flex; align-items: center; gap: 8px;">
                <code style="background: rgba(240, 136, 62, 0.15); color: #f0883e; padding: 4px 8px; border-radius: 4px; font-size: 14px; font-weight: 700;">{{ createdResult.tempPassword }}</code>
                <button class="btn btn-sm btn-secondary" @click="copyTempPassword" style="padding: 4px 8px; font-size: 11px;">
                  {{ copyLabel }}
                </button>
              </div>
            </div>
          </div>
          <button class="btn btn-primary" @click="closeCreateModal" style="width: 100%;">{{ t('close') }}</button>
        </div>

        <!-- Create form -->
        <div v-else>
          <div class="form-group">
            <label class="form-label">{{ t('fullName') }}</label>
            <input v-model="newUser.name" class="form-input" :placeholder="t('fullName')" id="new-user-name" />
          </div>
          <div class="form-group">
            <label class="form-label">{{ t('email') }}</label>
            <input v-model="newUser.email" type="email" class="form-input" placeholder="name@company.com" id="new-user-email" />
          </div>
          <div class="grid grid-2">
            <div class="form-group">
              <label class="form-label">{{ t('gender') }}</label>
              <select v-model="newUser.gender" class="form-select" id="new-user-gender">
                <option value="">{{ t('selectGender') }}</option>
                <option value="MALE">{{ t('male') }}</option>
                <option value="FEMALE">{{ t('female') }}</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">{{ t('role') }}</label>
              <select v-model="newUser.role" class="form-select">
                <option value="EMPLOYEE">{{ t('employee') }}</option>
                <option value="ADMIN">Admin</option>
              </select>
            </div>
          </div>
          <div v-if="newUser.gender === 'FEMALE'" class="form-group">
            <label class="form-label">{{ t('hijabQuestion') }}</label>
            <div style="display: flex; gap: 16px; margin-top: 8px;">
              <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; color: var(--text-secondary)">
                <input type="radio" v-model="newUser.wearsHijab" :value="true" /> {{ t('yes') }}
              </label>
              <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; color: var(--text-secondary)">
                <input type="radio" v-model="newUser.wearsHijab" :value="false" /> {{ t('no') }}
              </label>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">{{ t('phoneNumber') }}</label>
            <input v-model="newUser.phone" type="tel" class="form-input" placeholder="08xxxxxxxxxx" />
          </div>
          <div class="form-group">
            <label class="form-label">{{ t('tempPassword') }}</label>
            <input v-model="newUser.password" type="text" class="form-input" :placeholder="t('tempPasswordHint')" />
          </div>
          <div style="display: flex; gap: 12px; justify-content: flex-end;">
            <button class="btn btn-secondary" @click="showCreateModal = false">{{ t('cancel') }}</button>
            <button class="btn btn-primary" @click="createUser" :disabled="creating" id="submit-user">
              {{ creating ? t('creatingUser') : t('createUser') }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- User Detail Modal -->
    <div v-if="selectedUser" class="modal-overlay" @click="selectedUser = null">
      <div class="modal" @click.stop>
        <h3 class="modal-title">{{ selectedUser.name }}</h3>
        <div class="detail-row"><span class="detail-label">{{ t('email') }}</span><span>{{ selectedUser.email }}</span></div>
        <div class="detail-row"><span class="detail-label">{{ t('phoneNumber') }}</span><span>{{ selectedUser.phone || '-' }}</span></div>
        <div class="detail-row"><span class="detail-label">{{ t('gender') }}</span><span>{{ selectedUser.gender }}</span></div>
        <div class="detail-row"><span class="detail-label">{{ t('wearsHijab') }}</span><span>{{ selectedUser.wearsHijab ? t('yes') : t('no') }}</span></div>
        <div class="detail-row"><span class="detail-label">{{ t('role') }}</span><span class="badge" :class="selectedUser.role === 'ADMIN' ? 'badge-primary' : 'badge-info'">{{ selectedUser.role }}</span></div>
        <div class="detail-row"><span class="detail-label">{{ t('faceVerified') }}</span><span class="badge" :class="selectedUser.faceVerified ? 'badge-success' : 'badge-danger'">{{ selectedUser.faceVerified ? t('verified') : t('notVerified') }}</span></div>

        <div v-if="selectedUser.photos?.length" style="margin-top: 20px;">
          <h4 style="font-size: 14px; color: var(--text-secondary); margin-bottom: 12px;">{{ t('registrationPhotos') }}</h4>
          <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 12px;">
            <div v-for="(photo, idx) in selectedUser.photos" :key="photo.id" style="text-align: center; cursor: pointer;" @click="openUserPhoto(idx)">
              <img :src="`http://localhost:3000/uploads/${photo.filePath}`"
                style="width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 8px; border: 2px solid var(--border-color); transition: all 0.2s;"
                @mouseenter="$event.target.style.borderColor = 'var(--accent-primary)'"
                @mouseleave="$event.target.style.borderColor = 'var(--border-color)'" />
              <p style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">{{ photo.type }}</p>
            </div>
          </div>
        </div>

        <button class="btn btn-secondary" @click="selectedUser = null" style="margin-top: 20px; width: 100%;">{{ t('close') }}</button>
      </div>
    </div>

    <!-- PhotoViewer -->
    <PhotoViewer :visible="viewerVisible" :photos="viewerPhotos" :label="viewerLabel" @close="viewerVisible = false" />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useI18nStore } from '../stores/i18n'
import api from '../services/api'
import PhotoViewer from '../components/PhotoViewer.vue'

const i18nStore = useI18nStore()
const t = (key) => i18nStore.t(key)

const users = ref([]), loading = ref(true), selectedUser = ref(null)
const viewerVisible = ref(false), viewerPhotos = ref([]), viewerLabel = ref('')
const showCreateModal = ref(false), creating = ref(false), createError = ref('')
const createdResult = ref(null), copyLabel = ref('')

const newUser = reactive({ name: '', email: '', phone: '', gender: '', role: 'EMPLOYEE', wearsHijab: false, password: '' })

const loadUsers = async () => {
  try { const { data } = await api.get('/users'); users.value = data } catch {} finally { loading.value = false }
}

const viewUser = async (id) => {
  try { const { data } = await api.get(`/users/${id}`); selectedUser.value = data } catch {}
}

const openUserPhoto = (startIdx) => {
  if (!selectedUser.value?.photos) return
  viewerPhotos.value = selectedUser.value.photos.map(p => ({
    src: `http://localhost:3000/uploads/${p.filePath}`,
    label: p.type
  }))
  viewerLabel.value = `${t('registrationPhotos')} — ${selectedUser.value.name}`
  viewerVisible.value = true
}

const createUser = async () => {
  if (!newUser.name || !newUser.email || !newUser.gender) {
    createError.value = 'Name, email, and gender are required.'
    return
  }
  creating.value = true; createError.value = ''
  try {
    const { data } = await api.post('/users', {
      name: newUser.name,
      email: newUser.email,
      gender: newUser.gender,
      role: newUser.role,
      wearsHijab: newUser.wearsHijab,
      phone: newUser.phone || undefined,
      password: newUser.password || undefined
    })
    createdResult.value = data
    copyLabel.value = t('copyPassword')
    await loadUsers()
  } catch (err) {
    createError.value = err.response?.data?.error || 'Failed to create user.'
  } finally {
    creating.value = false
  }
}

const copyTempPassword = async () => {
  try {
    await navigator.clipboard.writeText(createdResult.value.tempPassword)
    copyLabel.value = t('copied')
    setTimeout(() => { copyLabel.value = t('copyPassword') }, 2000)
  } catch {
    // Fallback
    const el = document.createElement('textarea')
    el.value = createdResult.value.tempPassword
    document.body.appendChild(el); el.select(); document.execCommand('copy')
    document.body.removeChild(el)
    copyLabel.value = t('copied')
    setTimeout(() => { copyLabel.value = t('copyPassword') }, 2000)
  }
}

const closeCreateModal = () => {
  showCreateModal.value = false
  createdResult.value = null
  createError.value = ''
  Object.assign(newUser, { name: '', email: '', phone: '', gender: '', role: 'EMPLOYEE', wearsHijab: false, password: '' })
}

onMounted(() => loadUsers())
</script>

<style scoped>
.detail-row { display: flex; align-items: center; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid var(--border-subtle); font-size: 14px; }
.detail-label { color: var(--text-muted); font-size: 13px; }
</style>
