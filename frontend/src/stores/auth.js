import { defineStore } from 'pinia'
import api from '../services/api'

export const useAuthStore = defineStore('auth', {
    state: () => ({
        user: null,
        token: localStorage.getItem('token') || null,
        loading: false
    }),

    getters: {
        isAuthenticated: (state) => !!state.token,
        isAdmin: (state) => state.user?.role === 'ADMIN',
        isFaceVerified: (state) => state.user?.faceVerified === true
    },

    actions: {
        async login(email, password) {
            this.loading = true
            try {
                const { data } = await api.post('/auth/login', { email, password })
                this.token = data.token
                this.user = data.user
                localStorage.setItem('token', data.token)
                return data
            } finally {
                this.loading = false
            }
        },

        async checkAuth() {
            if (!this.token) return
            try {
                const { data } = await api.get('/auth/me')
                this.user = data
            } catch {
                this.logout()
            }
        },

        logout() {
            this.user = null
            this.token = null
            localStorage.removeItem('token')
        }
    }
})
