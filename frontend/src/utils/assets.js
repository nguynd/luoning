import client from '../api/client'

// Backend tra duong dan tuong doi ("/api/courses/11/thumbnail?v=...")
// -> ghep voi dia chi backend: "http://localhost:8080/api/courses/11/thumbnail?v=..."
// new URL(duongDan, goc): duong dan bat dau bang "/" se thay toan bo phan path cua goc
export function assetUrl(path) {
  if (!path) {
    return null
  }
  return new URL(path, client.defaults.baseURL).href
}
