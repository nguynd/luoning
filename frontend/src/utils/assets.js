import client from '../api/client'

// Backend tra duong dan tuong doi ("/api/courses/11/thumbnail?v=...")
// -> ghep voi dia chi API: "<dia chi trang>/api/courses/11/thumbnail?v=..."
// baseURL la "/api" (tuong doi) nen phai ghep voi window.location.origin truoc: new URL can goc tuyet doi.
// new URL(duongDan, goc): duong dan bat dau bang "/" se thay toan bo phan path cua goc
export function assetUrl(path) {
  if (!path) {
    return null
  }
  const apiBase = new URL(client.defaults.baseURL, window.location.origin)
  return new URL(path, apiBase).href
}
