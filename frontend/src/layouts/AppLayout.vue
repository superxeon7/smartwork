<template>
  <div class="app-layout">
    <aside class="sidebar" :class="{ collapsed: sidebarCollapsed }">
      <div class="sidebar-header">
        <div class="sidebar-logo">
          <span class="logo-icon">⚡</span>
          <span class="logo-text" v-show="!sidebarCollapsed">SmartWork</span>
        </div>
        <button class="sidebar-toggle" @click="sidebarCollapsed = !sidebarCollapsed">
          {{ sidebarCollapsed ? '→' : '←' }}
        </button>
      </div>

      <nav class="sidebar-nav">
        <router-link to="/" class="nav-item" exact-active-class="active">
          <span class="nav-icon">📊</span>
          <span class="nav-label" v-show="!sidebarCollapsed">{{ t('dashboard') }}</span>
        </router-link>
        <router-link to="/attendance" class="nav-item" active-class="active">
          <span class="nav-icon">📸</span>
          <span class="nav-label" v-show="!sidebarCollapsed">{{ t('attendance') }}</span>
        </router-link>
        <router-link to="/attendance/history" class="nav-item" active-class="active">
          <span class="nav-icon">📋</span>
          <span class="nav-label" v-show="!sidebarCollapsed">{{ t('history') }}</span>
        </router-link>
        <router-link to="/projects" class="nav-item" active-class="active">
          <span class="nav-icon">🗂️</span>
          <span class="nav-label" v-show="!sidebarCollapsed">{{ t('projects').replace(/^.*\s/, '') }}</span>
        </router-link>

        <div v-if="authStore.isAdmin" class="nav-section" v-show="!sidebarCollapsed">
          <span class="nav-section-title">{{ t('admin') }}</span>
        </div>
        <router-link v-if="authStore.isAdmin" to="/admin/attendance" class="nav-item" active-class="active">
          <span class="nav-icon">🔍</span>
          <span class="nav-label" v-show="!sidebarCollapsed">{{ t('monitorAbsensi') }}</span>
        </router-link>
        <router-link v-if="authStore.isAdmin" to="/admin/users" class="nav-item" active-class="active">
          <span class="nav-icon">👥</span>
          <span class="nav-label" v-show="!sidebarCollapsed">{{ t('manageUsers') }}</span>
        </router-link>
      </nav>

      <div class="sidebar-footer">
        <!-- Language Switcher -->
        <div class="lang-switch" v-show="!sidebarCollapsed">
          <button class="lang-btn" :class="{ active: i18nStore.locale === 'id' }" @click="i18nStore.setLocale('id')">🇮🇩 ID</button>
          <button class="lang-btn" :class="{ active: i18nStore.locale === 'en' }" @click="i18nStore.setLocale('en')">🇬🇧 EN</button>
        </div>
        <button v-show="sidebarCollapsed" class="lang-btn-mini" @click="i18nStore.toggleLocale()">
          {{ i18nStore.locale === 'id' ? '🇮🇩' : '🇬🇧' }}
        </button>

        <div class="user-info" v-show="!sidebarCollapsed">
          <div class="user-avatar">{{ authStore.user?.name?.charAt(0) }}</div>
          <div class="user-details">
            <div class="user-name">{{ authStore.user?.name }}</div>
            <div class="user-role badge" :class="authStore.isAdmin ? 'badge-primary' : 'badge-info'">
              {{ authStore.user?.role }}
            </div>
          </div>
        </div>
        <button class="btn btn-sm btn-danger" @click="handleLogout" style="width: 100%; margin-top: 12px;">
          {{ sidebarCollapsed ? '🚪' : t('logout') }}
        </button>
      </div>
    </aside>

    <main class="main-content">
      <router-view />
    </main>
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
const sidebarCollapsed = ref(false)

const t = (key) => i18nStore.t(key)

const handleLogout = () => {
  authStore.logout()
  router.push('/login')
}
</script>

<style scoped>
.app-layout {
  display: flex;
  min-height: 100vh;
}

.sidebar {
  width: var(--sidebar-width);
  background: var(--bg-sidebar);
  border-right: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  z-index: 100;
  transition: width 0.3s ease;
}

.sidebar.collapsed {
  width: 72px;
}

.sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 16px;
  border-bottom: 1px solid var(--border-subtle);
}

.sidebar-logo {
  display: flex;
  align-items: center;
  gap: 10px;
}

.logo-icon {
  font-size: 24px;
}

.logo-text {
  font-size: 18px;
  font-weight: 800;
  background: var(--gradient-primary);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.sidebar-toggle {
  background: none;
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
  width: 28px;
  height: 28px;
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  transition: var(--transition);
}

.sidebar-toggle:hover {
  border-color: var(--accent-primary);
  color: var(--accent-primary);
}

.sidebar-nav {
  flex: 1;
  padding: 12px 8px;
  overflow-y: auto;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  font-size: 14px;
  font-weight: 500;
  transition: var(--transition);
  margin-bottom: 2px;
  text-decoration: none;
}

.nav-item:hover {
  background: rgba(108, 99, 255, 0.08);
  color: var(--text-primary);
}

.nav-item.active {
  background: rgba(108, 99, 255, 0.12);
  color: var(--accent-primary);
}

.nav-icon {
  font-size: 18px;
  width: 24px;
  text-align: center;
  flex-shrink: 0;
}

.nav-section {
  padding: 20px 14px 6px;
}

.nav-section-title {
  font-size: 10px;
  font-weight: 800;
  color: var(--text-muted);
  letter-spacing: 1.5px;
}

.sidebar-footer {
  padding: 16px;
  border-top: 1px solid var(--border-subtle);
}

.lang-switch {
  display: flex;
  gap: 4px;
  margin-bottom: 12px;
  background: var(--bg-primary);
  border-radius: 8px;
  padding: 3px;
}

.lang-btn {
  flex: 1;
  padding: 6px 8px;
  border: none;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  font-family: 'Inter', sans-serif;
  cursor: pointer;
  transition: all 0.2s;
  background: transparent;
  color: var(--text-muted);
}

.lang-btn.active {
  background: var(--accent-primary);
  color: white;
  box-shadow: 0 0 8px rgba(108, 99, 255, 0.3);
}

.lang-btn:hover:not(.active) {
  color: var(--text-primary);
}

.lang-btn-mini {
  display: block;
  width: 100%;
  padding: 8px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: var(--bg-primary);
  font-size: 16px;
  cursor: pointer;
  text-align: center;
  margin-bottom: 12px;
  transition: all 0.2s;
}

.lang-btn-mini:hover {
  border-color: var(--accent-primary);
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.user-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--gradient-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 14px;
  color: white;
  flex-shrink: 0;
}

.user-name {
  font-size: 13px;
  font-weight: 600;
}

.user-role {
  margin-top: 2px;
  font-size: 10px;
}

.main-content {
  flex: 1;
  margin-left: var(--sidebar-width);
  padding: 32px;
  transition: margin-left 0.3s ease;
  min-height: 100vh;
}

.sidebar.collapsed ~ .main-content {
  margin-left: 72px;
}
</style>
