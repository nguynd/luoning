import { useCallback, useState } from 'react'
import client from '../api/client'

const MAX_MESSAGES = 300 // giu trong bo nho; buoi hoc dai khong lam trang nang dan

// Gop tin moi vao danh sach: bo trung theo id, sap xep theo id (id tang dan = thu tu luu DB).
// Cung 1 tin co the toi 2 lan: response cua POST (nguoi gui) + goi tin LiveKit (ca phong),
// hoac nam ca trong lich su lan goi tin den trong luc dang tai lich su
function merge(list, incoming) {
  const byId = new Map(list.map((message) => [message.id, message]))
  for (const message of incoming) {
    byId.set(message.id, message)
  }
  return [...byId.values()].sort((a, b) => a.id - b.id).slice(-MAX_MESSAGES)
}

// Chat cua 1 buoi hoc (L3)
export function useLiveChat(courseId, sessionId) {
  const key = `${courseId}-${sessionId}`
  // Gan danh sach voi buoi hoc tao ra no: doi buoi -> tu thanh rong, khong can reset trong effect
  const [state, setState] = useState({ key: null, messages: [] })
  const messages = state.key === key ? state.messages : []

  const receive = useCallback((incoming) => {
    setState((prev) => ({ key, messages: merge(prev.key === key ? prev.messages : [], incoming) }))
  }, [key])

  // Lich su 100 tin gan nhat. Trang goi MOI LAN (lai) ket noi phong: vao lop giua chung thay tin cu;
  // mat mang roi noi lai thi bu cac tin bi lo. Trung voi tin da co -> merge tu bo
  const loadHistory = useCallback(() => {
    client.get(`/courses/${courseId}/live/sessions/${sessionId}/messages`)
      .then((response) => receive(response.data))
      .catch(() => {
        // Khong tai duoc lich su van chat tiep duoc: chi thieu tin cu
      })
  }, [courseId, sessionId, receive])

  // Loi (429 gui qua nhanh, 409 buoi da ket thuc...) nem ra cho o nhap xu ly
  const send = useCallback(async (content) => {
    const response = await client.post(`/courses/${courseId}/live/sessions/${sessionId}/messages`, { content })
    receive([response.data]) // hien ngay, khong cho goi tin LiveKit quay ve
  }, [courseId, sessionId, receive])

  return { messages, receive, send, loadHistory }
}
