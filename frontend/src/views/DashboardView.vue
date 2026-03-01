<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('dashboard') }}</h1>
        <p class="page-subtitle">{{ t('welcomeUser') }} {{ authStore.user?.name }} 👋</p>
      </div>
    </div>

    <div class="grid grid-4" style="margin-bottom: 32px;">
      <div class="stat-card"><div class="stat-value">{{ stats.todayAttendance }}</div><div class="stat-label">{{ t('todayAttendance') }}</div></div>
      <div class="stat-card"><div class="stat-value">{{ stats.totalProjects }}</div><div class="stat-label">{{ t('activeProjects') }}</div></div>
      <div class="stat-card"><div class="stat-value">{{ stats.pendingTasks }}</div><div class="stat-label">{{ t('pendingTasks') }}</div></div>
      <div class="stat-card"><div class="stat-value">{{ stats.completedTasks }}</div><div class="stat-label">{{ t('completedTasks') }}</div></div>
    </div>

    <div class="grid grid-2">
      <div class="card">
        <div class="card-header"><h3 class="card-title">{{ t('quickAttendance') }}</h3></div>
        <p style="color: var(--text-secondary); margin-bottom: 16px; font-size: 14px;">{{ t('quickAttendanceDesc') }}</p>
        <router-link to="/attendance" class="btn btn-primary">{{ t('startAttendance') }}</router-link>
      </div>
      <div class="card">
        <div class="card-header"><h3 class="card-title">{{ t('myProjects') }}</h3></div>
        <div v-if="recentProjects.length === 0" class="empty-state" style="padding: 20px;"><p style="font-size: 14px;">{{ t('noProjectsYet') }}</p></div>
        <div v-else>
          <div v-for="project in recentProjects" :key="project.id" class="project-item">
            <router-link :to="`/projects/${project.id}`" class="project-link">
              <span>{{ project.name }}</span>
              <span class="badge badge-info">{{ project._count?.tasks || 0 }} {{ t('tasks') }}</span>
            </router-link>
          </div>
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

const stats = reactive({ todayAttendance: '—', totalProjects: 0, pendingTasks: 0, completedTasks: 0 })
const recentProjects = ref([])

onMounted(async () => {
  try {
    const { data: projects } = await api.get('/projects')
    recentProjects.value = projects.slice(0, 5)
    stats.totalProjects = projects.length
    const { data: attendance } = await api.get('/attendance')
    const today = new Date().toDateString()
    const todayRecords = attendance.data.filter(a => new Date(a.timestamp).toDateString() === today)
    stats.todayAttendance = todayRecords.length > 0 ? '✅' : '❌'
    let pending = 0, completed = 0
    for (const project of projects.slice(0, 10)) {
      try {
        const { data: tasks } = await api.get(`/tasks?projectId=${project.id}`)
        pending += tasks.filter(t => t.status === 'PENDING' || t.status === 'IN_PROGRESS').length
        completed += tasks.filter(t => t.status === 'DONE' || t.status === 'APPROVED').length
      } catch {}
    }
    stats.pendingTasks = pending; stats.completedTasks = completed
  } catch (err) { console.error(err) }
})
</script>

<style scoped>
.project-item { padding: 10px 0; border-bottom: 1px solid var(--border-subtle); }
.project-item:last-child { border-bottom: none; }
.project-link { display: flex; align-items: center; justify-content: space-between; color: var(--text-primary); font-size: 14px; font-weight: 500; }
.project-link:hover { color: var(--accent-primary); }
</style>
