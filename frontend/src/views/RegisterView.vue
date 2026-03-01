<template>
  <div class="auth-page">
    <div class="auth-card" style="max-width: 500px">
      <h1 class="auth-title">{{ t('createAccount') }}</h1>
      <p class="auth-subtitle">{{ t('joinSubtitle') }}</p>

      <div v-if="error" class="alert alert-error">{{ error }}</div>

      <form @submit.prevent="handleRegister">
        <div class="form-group">
          <label class="form-label">{{ t('fullName') }}</label>
          <input v-model="form.name" type="text" class="form-input" :placeholder="t('fullName')" required id="reg-name" />
        </div>
        <div class="form-group">
          <label class="form-label">{{ t('email') }}</label>
          <input v-model="form.email" type="email" class="form-input" placeholder="name@company.com" required id="reg-email" />
        </div>
        <div class="form-group">
          <label class="form-label">{{ t('password') }}</label>
          <input v-model="form.password" type="password" class="form-input" placeholder="Min 6 characters" required minlength="6" id="reg-password" />
        </div>
        <div class="form-group">
          <label class="form-label">{{ t('gender') }}</label>
          <select v-model="form.gender" class="form-select" required id="reg-gender">
            <option value="">{{ t('selectGender') }}</option>
            <option value="MALE">{{ t('male') }}</option>
            <option value="FEMALE">{{ t('female') }}</option>
          </select>
        </div>
        <div v-if="form.gender === 'FEMALE'" class="form-group">
          <label class="form-label">{{ t('hijabQuestion') }}</label>
          <div style="display: flex; gap: 16px; margin-top: 8px;">
            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; color: var(--text-secondary)">
              <input type="radio" v-model="form.wearsHijab" :value="true" name="hijab" /> {{ t('yesHijab') }}
            </label>
            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; color: var(--text-secondary)">
              <input type="radio" v-model="form.wearsHijab" :value="false" name="hijab" /> {{ t('no') }}
            </label>
          </div>
        </div>
        <button type="submit" class="btn btn-primary btn-lg" style="width: 100%" :disabled="loading" id="reg-btn">
          <span v-if="loading" class="spinner" style="width:20px;height:20px;border-width:2px"></span>
          {{ loading ? t('creatingAccount') : t('createAccount') }}
        </button>
      </form>

      <p class="auth-footer">
        {{ t('alreadyHaveAccount') }} <router-link to="/login">{{ t('signInLink') }}</router-link>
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
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useI18nStore } from '../stores/i18n'

const router = useRouter()
const authStore = useAuthStore()
const i18nStore = useI18nStore()
const t = (key) => i18nStore.t(key)

const form = reactive({ name: '', email: '', password: '', gender: '', wearsHijab: false })
const error = ref('')
const loading = ref(false)

const handleRegister = async () => {
  error.value = ''
  loading.value = true
  try {
    await authStore.register(form)
    router.push('/face-verification')
  } catch (err) {
    error.value = err.response?.data?.error || t('registrationFailed')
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
</style>
