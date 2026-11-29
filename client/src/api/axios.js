import axios from 'axios'

const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '')

const baseURL = rawApiUrl
  ? rawApiUrl.endsWith('/api')
    ? rawApiUrl
    : `${rawApiUrl}/api`
  : 'http://localhost:5000/api'

const api = axios.create({
  baseURL,
})

// Attach the JWT (if any) to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('clf_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default api