<template>
  <div class="auth-page">
    <div class="auth-card">
      <h1 class="auth-title">{{ t('welcomeBack') }}</h1>
      <p class="auth-subtitle">{{ t('signInSubtitle') }}</p>

      <div v-if="error" class="alert alert-error">{{ error }}</div>

      <form @submit.prevent="handleLogin">
        <div class="form-group">
          <label class="form-label">{{ t('email') }}</label>
          <input v-model="email" type="email" class="form-input" placeholder="name@company.com" required id="login-email" />
        </div>

        <div class="form-group">
          <label class="form-label">{{ t('password') }}</label>
          <input v-model="password" type="password" class="form-input" placeholder="••••••••" required id="login-password" />
        </div>

        <button type="submit" class="btn btn-primary btn-lg" style="width: 100%" :disabled="loading" id="login-btn">
          <span v-if="loading" class="spinner" style="width:20px;height:20px;border-width:2px"></span>
          {{ loading ? t('signingIn') : t('signIn') }}
        </button>
      </form>

      <p class="auth-footer">
        <router-link to="/forgot-password">{{ t('forgotPasswordLink') }}</router-link>
      </p>

      <div class="auth-internal-note">
        <span>🔒</span> {{ t('internalAppNote') }}
      </div>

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
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useI18nStore } from '../stores/i18n'

const router = useRouter()
const authStore = useAuthStore()
const i18nStore = useI18nStore()
const t = (key) => i18nStore.t(key)

const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

const handleLogin = async () => {
  error.value = ''
  loading.value = true
  try {
    await authStore.login(email.value, password.value)
    if (!authStore.user.faceVerified) {
      router.push('/face-verification')
    } else {
      router.push('/')
    }
  } catch (err) {
    error.value = err.response?.data?.error || t('loginFailed')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.lang-toggle {
  background: transparent;
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
  padding: 6px 16px;
  border-radius: 20px;
  font-size: 13px;
  cursor: pointer;
  font-family: 'Inter', sans-serif;
  transition: all 0.2s;
}
.lang-toggle:hover {
  border-color: var(--accent-primary);
  color: var(--accent-primary);
}
.auth-internal-note {
  display: flex;
  align-items: center;
  gap: 8px;
  justify-content: center;
  padding: 10px 16px;
  background: rgba(108, 99, 255, 0.06);
  border: 1px solid rgba(108, 99, 255, 0.15);
  border-radius: 8px;
  margin-top: 12px;
  font-size: 12px;
  color: var(--text-muted);
}
</style>
