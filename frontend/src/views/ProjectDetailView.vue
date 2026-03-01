<template>
  <div>
    <div v-if="loading" class="loading-page"><div class="spinner"></div><span>{{ t('loading') }}</span></div>
    <div v-else-if="project">
      <div class="page-header">
        <div>
          <h1 class="page-title">{{ project.name }}</h1>
          <p class="page-subtitle">{{ project.description || t('noDescription') }}</p>
        </div>
        <div style="display: flex; gap: 8px;">
          <button v-if="canCreateTask" class="btn btn-primary" @click="showTaskModal = true">{{ t('createTask') }}</button>
          <button v-if="authStore.isAdmin" class="btn btn-secondary" @click="showMemberModal = true">{{ t('addMember') }}</button>
        </div>
      </div>

      <div class="card" style="margin-bottom: 24px;">
        <div class="card-header"><h3 class="card-title">{{ t('teamMembers') }}</h3></div>
        <div style="display: flex; flex-wrap: wrap; gap: 12px;">
          <div v-for="member in project.members" :key="member.id" class="member-chip">
            <div class="member-chip-avatar">{{ member.user.name.charAt(0) }}</div>
            <div><div style="font-size: 13px; font-weight: 600;">{{ member.user.name }}</div><div style="font-size: 11px; color: var(--text-muted);">{{ member.role }}</div></div>
            <button v-if="authStore.isAdmin" class="btn btn-sm btn-danger" style="margin-left: auto; padding: 4px 8px;" @click="removeMember(member.userId)">×</button>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">{{ t('taskList') }}</h3>
          <select v-model="statusFilter" class="form-select" style="width: auto; padding: 6px 30px 6px 12px; font-size: 12px;">
            <option value="">{{ t('allStatus') }}</option>
            <option value="PENDING">{{ t('pending') }}</option>
            <option value="IN_PROGRESS">{{ t('inProgress') }}</option>
            <option value="DONE">{{ t('done') }}</option>
            <option value="APPROVED">{{ t('approved') }}</option>
          </select>
        </div>
        <div v-if="filteredTasks.length === 0" class="empty-state" style="padding: 30px;"><p style="font-size: 14px;">{{ t('noTasksFound') }}</p></div>
        <div v-else>
          <div v-for="task in filteredTasks" :key="task.id" class="task-row" @click="$router.push(`/tasks/${task.id}`)">
            <div style="flex: 1;">
              <div style="font-weight: 600; font-size: 14px; margin-bottom: 4px;">{{ task.title }}</div>
              <div style="font-size: 12px; color: var(--text-muted);">
                {{ t('assigned') }}: {{ task.assignedTo?.name || t('unassigned') }}
                <span v-if="task.deadline"> · {{ t('due') }}: {{ new Date(task.deadline).toLocaleDateString('id-ID') }}</span>
              </div>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <span class="badge" :class="`badge-${priorityColor(task.priority)}`">{{ task.priority }}</span>
              <span class="badge" :class="`status-${task.status.toLowerCase()}`">{{ task.status.replace('_', ' ') }}</span>
              <span v-if="task._count?.comments" style="font-size: 12px; color: var(--text-muted);">💬 {{ task._count.comments }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Create Task Modal -->
    <div v-if="showTaskModal" class="modal-overlay" @click="showTaskModal = false">
      <div class="modal" @click.stop>
        <h3 class="modal-title">{{ t('createNewTask') }}</h3>
        <div v-if="taskError" class="alert alert-error">{{ taskError }}</div>
        <div class="form-group"><label class="form-label">{{ t('taskTitle') }}</label><input v-model="newTask.title" class="form-input" :placeholder="t('taskTitle')" /></div>
        <div class="form-group"><label class="form-label">{{ t('description') }}</label><textarea v-model="newTask.description" class="form-textarea" :placeholder="t('description')"></textarea></div>
        <div class="grid grid-2">
          <div class="form-group">
            <label class="form-label">{{ t('assignTo') }}</label>
            <select v-model="newTask.assignedToId" class="form-select"><option value="">{{ t('unassigned') }}</option><option v-for="m in project.members" :key="m.userId" :value="m.userId">{{ m.user.name }}</option></select>
          </div>
          <div class="form-group">
            <label class="form-label">{{ t('priority') }}</label>
            <select v-model="newTask.priority" class="form-select"><option value="LOW">{{ t('low') }}</option><option value="MEDIUM">{{ t('medium') }}</option><option value="HIGH">{{ t('high') }}</option></select>
          </div>
        </div>
        <div class="form-group"><label class="form-label">{{ t('deadline') }}</label><input v-model="newTask.deadline" type="date" class="form-input" /></div>
        <div style="display: flex; gap: 12px; justify-content: flex-end;">
          <button class="btn btn-secondary" @click="showTaskModal = false">{{ t('cancel') }}</button>
          <button class="btn btn-primary" @click="createTask" :disabled="creatingTask">{{ creatingTask ? t('creatingTask') : t('createTask') }}</button>
        </div>
      </div>
    </div>

    <!-- Add Member Modal -->
    <div v-if="showMemberModal" class="modal-overlay" @click="showMemberModal = false">
      <div class="modal" @click.stop>
        <h3 class="modal-title">{{ t('addTeamMember') }}</h3>
        <div v-if="memberError" class="alert alert-error">{{ memberError }}</div>
        <div class="form-group">
          <label class="form-label">{{ t('selectUser') }}</label>
          <select v-model="newMember.userId" class="form-select"><option value="">{{ t('selectUser') }}</option><option v-for="user in availableUsers" :key="user.id" :value="user.id">{{ user.name }} ({{ user.email }})</option></select>
        </div>
        <div class="form-group">
          <label class="form-label">{{ t('projectRole') }}</label>
          <select v-model="newMember.role" class="form-select">
            <option value="Project Manager">{{ t('projectManager') }}</option><option value="Frontend Engineer">{{ t('frontendEngineer') }}</option>
            <option value="Backend Engineer">{{ t('backendEngineer') }}</option><option value="QA">{{ t('qa') }}</option>
            <option value="Designer">{{ t('designer') }}</option><option value="Member">{{ t('member') }}</option>
          </select>
        </div>
        <div style="display: flex; gap: 12px; justify-content: flex-end;">
          <button class="btn btn-secondary" @click="showMemberModal = false">{{ t('cancel') }}</button>
          <button class="btn btn-primary" @click="addMember" :disabled="addingMember">{{ addingMember ? t('addingMember') : t('addMember') }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useI18nStore } from '../stores/i18n'
import api from '../services/api'

const route = useRoute()
const authStore = useAuthStore()
const i18nStore = useI18nStore()
const t = (key) => i18nStore.t(key)

const project = ref(null), loading = ref(true), statusFilter = ref('')
const showTaskModal = ref(false), showMemberModal = ref(false)
const taskError = ref(''), memberError = ref(''), creatingTask = ref(false), addingMember = ref(false)
const availableUsers = ref([])
const newTask = reactive({ title: '', description: '', assignedToId: '', priority: 'MEDIUM', deadline: '' })
const newMember = reactive({ userId: '', role: 'Member' })

const canCreateTask = computed(() => {
  if (authStore.isAdmin) return true
  return project.value?.members?.find(m => m.userId === authStore.user?.id)?.role === 'Project Manager'
})

const filteredTasks = computed(() => {
  if (!project.value?.tasks) return []
  return statusFilter.value ? project.value.tasks.filter(t => t.status === statusFilter.value) : project.value.tasks
})

const priorityColor = (p) => ({ HIGH: 'danger', MEDIUM: 'warning', LOW: 'info' }[p] || 'info')

const loadProject = async () => {
  try { const { data } = await api.get(`/projects/${route.params.id}`); project.value = data } catch {} finally { loading.value = false }
}

const createTask = async () => {
  if (!newTask.title) { taskError.value = `${t('taskTitle')} required.`; return }
  creatingTask.value = true; taskError.value = ''
  try { await api.post('/tasks', { ...newTask, projectId: project.value.id }); showTaskModal.value = false; Object.assign(newTask, { title: '', description: '', assignedToId: '', priority: 'MEDIUM', deadline: '' }); await loadProject() }
  catch (err) { taskError.value = err.response?.data?.error || 'Failed.' } finally { creatingTask.value = false }
}

const addMember = async () => {
  if (!newMember.userId) { memberError.value = t('selectUser'); return }
  addingMember.value = true; memberError.value = ''
  try { await api.post(`/projects/${project.value.id}/members`, newMember); showMemberModal.value = false; newMember.userId = ''; newMember.role = 'Member'; await loadProject() }
  catch (err) { memberError.value = err.response?.data?.error || 'Failed.' } finally { addingMember.value = false }
}

const removeMember = async (userId) => {
  if (!confirm(t('removeMember'))) return
  try { await api.delete(`/projects/${project.value.id}/members/${userId}`); await loadProject() } catch {}
}

onMounted(async () => {
  await loadProject()
  if (authStore.isAdmin) { try { const { data } = await api.get('/users'); availableUsers.value = data } catch {} }
})
</script>

<style scoped>
.member-chip { display: flex; align-items: center; gap: 10px; padding: 8px 14px; background: var(--bg-secondary); border-radius: var(--radius-sm); border: 1px solid var(--border-subtle); min-width: 200px; }
.member-chip-avatar { width: 32px; height: 32px; border-radius: 50%; background: var(--gradient-primary); display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 700; color: white; flex-shrink: 0; }
.task-row { display: flex; align-items: center; padding: 14px 0; border-bottom: 1px solid var(--border-subtle); cursor: pointer; transition: var(--transition); }
.task-row:hover { background: rgba(108, 99, 255, 0.04); margin: 0 -24px; padding-left: 24px; padding-right: 24px; }
.task-row:last-child { border-bottom: none; }
</style>
