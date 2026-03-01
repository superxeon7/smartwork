<template>
  <div class="auth-page">
    <div class="auth-card">
      <h1 class="auth-title">{{ t('forgotPassword') }}</h1>
      <p class="auth-subtitle">{{ t('forgotPasswordSubtitle') }}</p>

      <div v-if="error" class="alert alert-error">{{ error }}</div>
      <div v-if="success" class="alert alert-success">{{ success }}</div>

      <form v-if="!success" @submit.prevent="handleSubmit">
        <div class="form-group">
          <label class="form-label">{{ t('email') }}</label>
          <input v-model="email" type="email" class="form-input" placeholder="name@company.com" required id="forgot-email" />
        </div>
        <button type="submit" class="btn btn-primary btn-lg" style="width: 100%" :disabled="loading" id="forgot-btn">
          <span v-if="loading" class="spinner" style="width:20px;height:20px;border-width:2px"></span>
          {{ loading ? t('sending') : t('sendResetLink') }}
        </button>
      </form>

      <div v-if="success" style="text-align: center; margin-top: 16px;">
        <p style="color: var(--text-muted); font-size: 13px;">{{ t('checkEmailInbox') }}</p>
      </div>

      <p class="auth-footer">
        <router-link to="/login">← {{ t('backToLogin') }}</router-link>
      </p>

      <div style="text-align: center; margin-top: 16px;">
        <button class="lang-toggle" @click="i18nStore.toggleLocale()">
          {{ i18nStore.locale === 'id' ? '🇮🇩 Bahasa Indonesia' : '🇬🇧 English' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18nStore } from '../stores/i18n'
import api from '../services/api'

const i18nStore = useI18nStore()
const t = (key) => i18nStore.t(key)

const email = ref('')
const error = ref('')
const success = ref('')
const loading = ref(false)

const handleSubmit = async () => {
  error.value = ''
  loading.value = true
  try {
    const { data } = await api.post('/auth/forgot-password', { email: email.value })
    success.value = data.message || t('resetLinkSent')
  } catch (err) {
    error.value = err.response?.data?.error || t('resetFailed')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.lang-toggle { background: transparent; border: 1px solid var(--border-color); color: var(--text-secondary); padding: 6px 16px; border-radius: 20px; font-size: 13px; cursor: pointer; font-family: 'Inter', sans-serif; transition: all 0.2s; }
.lang-toggle:hover { border-color: var(--accent-primary); color: var(--accent-primary); }
</style>
