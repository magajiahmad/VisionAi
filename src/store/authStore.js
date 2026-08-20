import { create } from 'zustand'
import api from '../utils/api'

const useAuthStore = create((set, get) => ({
  user: null,
  token: localStorage.getItem('vision_token'),
  loading: false,
  error: null,

  setToken: (token) => {
    localStorage.setItem('vision_token', token)
    set({ token })
  },

  login: async (email, password) => {
    set({ loading: true, error: null })
    try {
      const res = await api.post('/auth/login', { email, password })
      const { access_token, user } = res.data
      localStorage.setItem('vision_token', access_token)
      set({ token: access_token, user, loading: false })
      return true
    } catch (e) {
      set({ error: e.response?.data?.detail || 'Login failed', loading: false })
      return false
    }
  },

  signup: async (data) => {
    set({ loading: true, error: null })
    try {
      const res = await api.post('/auth/signup', data)
      const { access_token, user } = res.data
      localStorage.setItem('vision_token', access_token)
      set({ token: access_token, user, loading: false })
      return true
    } catch (e) {
      set({ error: e.response?.data?.detail || 'Signup failed', loading: false })
      return false
    }
  },

  loadProfile: async () => {
    try {
      const res = await api.get('/users/profile')
      set({ user: res.data })
    } catch {
      get().logout()
    }
  },

  logout: () => {
    localStorage.removeItem('vision_token')
    set({ user: null, token: null })
  },

  clearError: () => set({ error: null })
}))

export default useAuthStore