<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('projects') }}</h1>
        <p class="page-subtitle">{{ t('projectsSubtitle') }}</p>
      </div>
      <button v-if="authStore.isAdmin" class="btn btn-primary" @click="showCreateModal = true" id="create-project-btn">{{ t('newProject') }}</button>
    </div>

    <div v-if="loading" class="loading-page"><div class="spinner"></div><span>{{ t('loading') }}</span></div>
    <div v-else-if="projects.length === 0" class="empty-state">
      <div class="empty-state-icon">🗂️</div>
      <p class="empty-state-text">{{ t('noProjectsYet') }}</p>
    </div>
    <div v-else class="grid grid-3">
      <div v-for="project in projects" :key="project.id" class="card" style="cursor: pointer" @click="$router.push(`/projects/${project.id}`)">
        <div class="card-header">
          <h3 class="card-title">{{ project.name }}</h3>
          <span class="badge badge-info">{{ project._count?.tasks || 0 }} {{ t('tasks') }}</span>
        </div>
        <p style="color: var(--text-secondary); font-size: 14px; margin-bottom: 16px; min-height: 40px;">{{ project.description || t('noDescription') }}</p>
        <div style="display: flex; align-items: center; gap: 8px;">
          <div v-for="member in project.members?.slice(0, 4)" :key="member.id" class="member-avatar" :title="member.user.name">{{ member.user.name.charAt(0) }}</div>
          <span v-if="(project.members?.length || 0) > 4" style="color: var(--text-muted); font-size: 12px;">+{{ project.members.length - 4 }}</span>
        </div>
      </div>
    </div>

    <div v-if="showCreateModal" class="modal-overlay" @click="showCreateModal = false">
      <div class="modal" @click.stop>
        <h3 class="modal-title">{{ t('createNewProject') }}</h3>
        <div v-if="createError" class="alert alert-error">{{ createError }}</div>
        <div class="form-group">
          <label class="form-label">{{ t('projectName') }}</label>
          <input v-model="newProject.name" class="form-input" :placeholder="t('projectName')" />
        </div>
        <div class="form-group">
          <label class="form-label">{{ t('description') }}</label>
          <textarea v-model="newProject.description" class="form-textarea" :placeholder="t('projectDescription')"></textarea>
        </div>
        <div style="display: flex; gap: 12px; justify-content: flex-end;">
          <button class="btn btn-secondary" @click="showCreateModal = false">{{ t('cancel') }}</button>
          <button class="btn btn-primary" @click="createProject" :disabled="creating">{{ creating ? t('creatingProject') : t('createProject') }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useI18nStore } from '../stores/i18n'
import api from '../services/api'

const authStore = useAuthStore()
const i18nStore = useI18nStore()
const t = (key) => i18nStore.t(key)

const projects = ref([]), loading = ref(true), showCreateModal = ref(false), creating = ref(false), createError = ref('')
const newProject = reactive({ name: '', description: '' })

const loadProjects = async () => {
  try { const { data } = await api.get('/projects'); projects.value = data } catch (err) { console.error(err) } finally { loading.value = false }
}

const createProject = async () => {
  if (!newProject.name) { createError.value = `${t('projectName')} required.`; return }
  creating.value = true; createError.value = ''
  try { await api.post('/projects', newProject); showCreateModal.value = false; newProject.name = ''; newProject.description = ''; await loadProjects() }
  catch (err) { createError.value = err.response?.data?.error || 'Failed.' } finally { creating.value = false }
}

onMounted(() => loadProjects())
</script>

<style scoped>
.member-avatar { width: 28px; height: 28px; border-radius: 50%; background: var(--gradient-primary); display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; color: white; }
</style>
