<template>
  <div class="auth-page">
    <div class="auth-card">
      <h1 class="auth-title">{{ t('resetPassword') }}</h1>
      <p class="auth-subtitle">{{ t('resetPasswordSubtitle') }}</p>

      <div v-if="error" class="alert alert-error">{{ error }}</div>
      <div v-if="success" class="alert alert-success">{{ success }}</div>

      <form v-if="!success" @submit.prevent="handleReset">
        <div class="form-group">
          <label class="form-label">{{ t('newPassword') }}</label>
          <input v-model="newPassword" type="password" class="form-input" placeholder="Min 6 characters" required minlength="6" id="new-password" />
        </div>
        <div class="form-group">
          <label class="form-label">{{ t('confirmPassword') }}</label>
          <input v-model="confirmPassword" type="password" class="form-input" placeholder="••••••••" required minlength="6" id="confirm-password" />
        </div>
        <button type="submit" class="btn btn-primary btn-lg" style="width: 100%" :disabled="loading" id="reset-btn">
          <span v-if="loading" class="spinner" style="width:20px;height:20px;border-width:2px"></span>
          {{ loading ? t('resetting') : t('resetPassword') }}
        </button>
      </form>

      <div v-if="success" style="text-align: center; margin-top: 20px;">
        <router-link to="/login" class="btn btn-primary">{{ t('signIn') }}</router-link>
      </div>

      <p class="auth-footer">
        <router-link to="/login">← {{ t('backToLogin') }}</router-link>
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18nStore } from '../stores/i18n'
import api from '../services/api'

const route = useRoute()
const i18nStore = useI18nStore()
const t = (key) => i18nStore.t(key)

const newPassword = ref('')
const confirmPassword = ref('')
const error = ref('')
const success = ref('')
const loading = ref(false)
const token = ref('')

onMounted(() => {
  token.value = route.query.token || ''
  if (!token.value) {
    error.value = t('invalidResetToken')
  }
})

const handleReset = async () => {
  error.value = ''
  if (newPassword.value !== confirmPassword.value) {
    error.value = t('passwordMismatch')
    return
  }
  loading.value = true
  try {
    const { data } = await api.post('/auth/reset-password', {
      token: token.value,
      newPassword: newPassword.value
    })
    success.value = data.message || t('passwordResetSuccess')
  } catch (err) {
    error.value = err.response?.data?.error || t('resetFailed')
  } finally {
    loading.value = false
  }
}
</script>
