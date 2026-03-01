import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const routes = [
    {
        path: '/login',
        name: 'Login',
        component: () => import('../views/LoginView.vue'),
        meta: { guest: true }
    },
    {
        path: '/forgot-password',
        name: 'ForgotPassword',
        component: () => import('../views/ForgotPasswordView.vue'),
        meta: { guest: true }
    },
    {
        path: '/reset-password',
        name: 'ResetPassword',
        component: () => import('../views/ResetPasswordView.vue'),
        meta: { guest: true }
    },
    {
        path: '/face-verification',
        name: 'FaceVerification',
        component: () => import('../views/FaceVerificationView.vue'),
        meta: { requiresAuth: true }
    },
    {
        path: '/',
        component: () => import('../layouts/AppLayout.vue'),
        meta: { requiresAuth: true, requiresFace: true },
        children: [
            {
                path: '',
                name: 'Dashboard',
                component: () => import('../views/DashboardView.vue')
            },
            {
                path: 'attendance',
                name: 'Attendance',
                component: () => import('../views/AttendanceView.vue')
            },
            {
                path: 'attendance/history',
                name: 'AttendanceHistory',
                component: () => import('../views/AttendanceHistoryView.vue')
            },
            {
                path: 'projects',
                name: 'Projects',
                component: () => import('../views/ProjectsView.vue')
            },
            {
                path: 'projects/:id',
                name: 'ProjectDetail',
                component: () => import('../views/ProjectDetailView.vue')
            },
            {
                path: 'tasks/:id',
                name: 'TaskDetail',
                component: () => import('../views/TaskDetailView.vue')
            },
            {
                path: 'admin/attendance',
                name: 'AdminAttendance',
                component: () => import('../views/AdminAttendanceView.vue'),
                meta: { adminOnly: true }
            },
            {
                path: 'admin/users',
                name: 'AdminUsers',
                component: () => import('../views/AdminUsersView.vue'),
                meta: { adminOnly: true }
            }
        ]
    },
    // Catch-all redirect
    { path: '/:pathMatch(.*)*', redirect: '/login' }
]

const router = createRouter({
    history: createWebHistory(),
    routes
})

router.beforeEach((to, from, next) => {
    const authStore = useAuthStore()

    if (to.meta.requiresAuth && !authStore.isAuthenticated) {
        return next('/login')
    }

    if (to.meta.guest && authStore.isAuthenticated) {
        if (!authStore.user?.faceVerified) {
            return next('/face-verification')
        }
        return next('/')
    }

    if (to.meta.requiresFace && authStore.user && !authStore.user.faceVerified) {
        return next('/face-verification')
    }

    if (to.meta.adminOnly && authStore.user?.role !== 'ADMIN') {
        return next('/')
    }

    next()
})

export default router
