import axios from 'axios'

// Moi request goi API deu dung chung cau hinh nay.
// Duong dan TUONG DOI "/api": goi ve chinh dia chi dang mo trang.
// - Dev: Vite chuyen tiep /api sang backend 8080 (vite.config.js)
// - Docker / server: Nginx chuyen tiep /api sang container backend
// -> khong ghi cung "localhost:8080", mo tu may nao / ten mien nao cung dung
const client = axios.create({
  baseURL: '/api',
})

// Tu gan token vao moi request neu da dang nhap
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Token het han hoac tai khoan bi khoa (backend tra 401 cho request CO token)
// -> xoa token va bao cho AuthContext dang xuat, o BAT KY trang nao
client.interceptors.response.use(
  (response) => response,
  (error) => {
    const sentToken = Boolean(error.config?.headers?.Authorization)
    if (error.response?.status === 401 && sentToken) {
      localStorage.removeItem('accessToken')
      window.dispatchEvent(new Event('auth:expired'))
    }
    // Van nem loi tiep de trang dang goi tu xu ly (hien thong bao...)
    return Promise.reject(error)
  },
)

export default client
