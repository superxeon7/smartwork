<template>
  <div>
    <div v-if="loading" class="loading-page"><div class="spinner"></div><span>{{ t('loading') }}</span></div>
    <div v-else-if="task">
      <div class="page-header">
        <div>
          <p style="color: var(--text-muted); font-size: 13px; margin-bottom: 4px;">
            <router-link :to="`/projects/${task.project?.id}`">{{ task.project?.name }}</router-link> / {{ t('task') }}
          </p>
          <h1 class="page-title">{{ task.title }}</h1>
        </div>
      </div>

      <div class="grid grid-2">
        <div>
          <div class="card" style="margin-bottom: 24px;">
            <div class="card-header"><h3 class="card-title">{{ t('taskDescription') }}</h3></div>
            <p style="color: var(--text-secondary); font-size: 14px; white-space: pre-wrap;">{{ task.description || t('noDescriptionProvided') }}</p>
          </div>

          <div v-if="task.attachments?.length" class="card" style="margin-bottom: 24px;">
            <div class="card-header"><h3 class="card-title">{{ t('attachments') }}</h3></div>
            <div v-for="att in task.attachments" :key="att.id" style="margin-bottom: 8px;">
              <a :href="`http://localhost:3000/uploads/${att.filePath}`" target="_blank" style="color: var(--accent-primary); font-size: 14px;">📄 {{ att.fileName }}</a>
            </div>
          </div>

          <div class="card">
            <div class="card-header"><h3 class="card-title">{{ t('comments') }}</h3><span class="badge badge-info">{{ task.comments?.length || 0 }}</span></div>
            <div v-if="!task.comments?.length" style="color: var(--text-muted); font-size: 14px; padding: 16px 0;">{{ t('noCommentsYet') }}</div>
            <div v-for="comment in task.comments" :key="comment.id" class="comment-item">
              <div class="comment-header">
                <div class="comment-avatar">{{ comment.user.name.charAt(0) }}</div>
                <div><span class="comment-author">{{ comment.user.name }}</span><span class="comment-time">{{ new Date(comment.createdAt).toLocaleString('id-ID') }}</span></div>
                <div v-if="comment.userId === authStore.user?.id" style="margin-left: auto; display: flex; gap: 4px;">
                  <button class="btn btn-sm btn-secondary" @click="editComment(comment)">✏️</button>
                  <button class="btn btn-sm btn-danger" @click="deleteCommentAction(comment.id)">🗑️</button>
                </div>
              </div>
              <div v-if="editingId === comment.id" style="margin-top: 8px;">
                <textarea v-model="editContent" class="form-textarea" style="min-height: 60px;"></textarea>
                <div style="display: flex; gap: 8px; margin-top: 8px;">
                  <button class="btn btn-sm btn-primary" @click="saveEdit(comment.id)">{{ t('save') }}</button>
                  <button class="btn btn-sm btn-secondary" @click="editingId = null">{{ t('cancel') }}</button>
                </div>
              </div>
              <p v-else class="comment-body">{{ comment.content }}</p>
            </div>
            <div style="margin-top: 16px; border-top: 1px solid var(--border-subtle); padding-top: 16px;">
              <textarea v-model="newComment" class="form-textarea" :placeholder="t('writeComment')" style="min-height: 80px;"></textarea>
              <button class="btn btn-primary btn-sm" @click="addComment" :disabled="!newComment.trim() || commenting" style="margin-top: 8px;">
                {{ commenting ? t('posting') : t('postComment') }}
              </button>
            </div>
          </div>
        </div>

        <div>
          <div class="card">
            <h3 style="font-size: 14px; font-weight: 700; color: var(--text-secondary); margin-bottom: 16px;">{{ t('details').toUpperCase() }}</h3>
            <div class="detail-row"><span class="detail-label">{{ t('status') }}</span><span class="badge" :class="`status-${task.status.toLowerCase()}`">{{ task.status.replace('_', ' ') }}</span></div>
            <div class="detail-row"><span class="detail-label">{{ t('priority') }}</span><span class="badge" :class="`badge-${task.priority === 'HIGH' ? 'danger' : task.priority === 'MEDIUM' ? 'warning' : 'info'}`">{{ task.priority }}</span></div>
            <div class="detail-row"><span class="detail-label">{{ t('assignedTo') }}</span><span>{{ task.assignedTo?.name || t('unassigned') }}</span></div>
            <div class="detail-row"><span class="detail-label">{{ t('createdBy') }}</span><span>{{ task.createdBy?.name }}</span></div>
            <div class="detail-row"><span class="detail-label">{{ t('deadline') }}</span><span>{{ task.deadline ? new Date(task.deadline).toLocaleDateString('id-ID') : '—' }}</span></div>
            <div class="detail-row"><span class="detail-label">{{ t('createdAt') }}</span><span>{{ new Date(task.createdAt).toLocaleDateString('id-ID') }}</span></div>
            <div style="margin-top: 20px; border-top: 1px solid var(--border-subtle); padding-top: 16px;">
              <h4 style="font-size: 13px; color: var(--text-secondary); margin-bottom: 12px;">{{ t('updateStatus') }}</h4>
              <div style="display: flex; flex-direction: column; gap: 8px;">
                <button v-if="canMarkInProgress" class="btn btn-sm btn-secondary" @click="updateStatus('IN_PROGRESS')" style="width: 100%">{{ t('startWorking') }}</button>
                <button v-if="canMarkDone" class="btn btn-sm btn-primary" @click="updateStatus('DONE')" style="width: 100%">{{ t('markAsDone') }}</button>
                <button v-if="canApprove" class="btn btn-sm" style="width: 100%; background: var(--gradient-primary); color: white;" @click="updateStatus('APPROVED')">{{ t('approve') }}</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useI18nStore } from '../stores/i18n'
import api from '../services/api'

const route = useRoute()
const authStore = useAuthStore()
const i18nStore = useI18nStore()
const t = (key) => i18nStore.t(key)

const task = ref(null), loading = ref(true), newComment = ref(''), commenting = ref(false), editingId = ref(null), editContent = ref('')

const canMarkInProgress = computed(() => task.value && (task.value.assignedToId === authStore.user?.id || authStore.isAdmin) && task.value.status === 'PENDING')
const canMarkDone = computed(() => task.value && task.value.assignedToId === authStore.user?.id && ['PENDING', 'IN_PROGRESS'].includes(task.value.status))
const canApprove = computed(() => task.value?.status === 'DONE' && authStore.isAdmin)

const loadTask = async () => { try { const { data } = await api.get(`/tasks/${route.params.id}`); task.value = data } catch {} finally { loading.value = false } }
const updateStatus = async (status) => { try { await api.patch(`/tasks/${task.value.id}/status`, { status }); await loadTask() } catch (err) { alert(err.response?.data?.error || 'Failed') } }
const addComment = async () => { commenting.value = true; try { await api.post('/comments', { content: newComment.value, taskId: task.value.id }); newComment.value = ''; await loadTask() } catch {} finally { commenting.value = false } }
const editComment = (c) => { editingId.value = c.id; editContent.value = c.content }
const saveEdit = async (id) => { try { await api.put(`/comments/${id}`, { content: editContent.value }); editingId.value = null; await loadTask() } catch {} }
const deleteCommentAction = async (id) => { if (!confirm(t('deleteComment'))) return; try { await api.delete(`/comments/${id}`); await loadTask() } catch {} }

onMounted(() => loadTask())
</script>

<style scoped>
.detail-row { display: flex; align-items: center; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid var(--border-subtle); font-size: 14px; }
.detail-label { color: var(--text-muted); font-size: 13px; }
.comment-item { padding: 14px 0; border-bottom: 1px solid var(--border-subtle); }
.comment-item:last-child { border-bottom: none; }
.comment-header { display: flex; align-items: center; gap: 10px; }
.comment-avatar { width: 28px; height: 28px; border-radius: 50%; background: var(--gradient-primary); display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; color: white; flex-shrink: 0; }
.comment-author { font-size: 13px; font-weight: 600; }
.comment-time { font-size: 11px; color: var(--text-muted); margin-left: 8px; }
.comment-body { margin-top: 8px; font-size: 14px; color: var(--text-secondary); padding-left: 38px; }
</style>
