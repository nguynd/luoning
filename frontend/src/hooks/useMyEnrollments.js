import { useEffect, useState } from 'react'
import client from '../api/client'
import { useAuth } from '../context/AuthContext'

// Khoa hoc vien dang nhap da dang ky (dung chung: trang chu, trang /courses).
// Tra ve: { enrollments, ready }
// - Khong phai hoc vien (khach / giang vien / admin): enrollments = [], ready = true ngay
// - Hoc vien: ready = false toi khi tai xong -> trang cho roi moi ve, khoi nhay giao dien
export function useMyEnrollments() {
  const { user, loading: authLoading } = useAuth()
  const isStudent = user?.role === 'STUDENT'
  const [state, setState] = useState({ userId: null, enrollments: null })

  useEffect(() => {
    if (!isStudent) {
      return
    }
    const userId = user.id
    client.get('/enrollments/me')
      .then((response) => setState({ userId, enrollments: response.data }))
      .catch(() => setState({ userId, enrollments: [] })) // loi -> coi nhu chua dang ky gi, trang van dung
  }, [isStudent, user?.id])

  if (authLoading) {
    return { enrollments: [], ready: false }
  }
  if (!isStudent) {
    return { enrollments: [], ready: true }
  }
  // Du lieu cua tai khoan khac (vua dang xuat / dang nhap tai khoan khac) -> coi nhu dang tai
  const mine = state.userId === user.id ? state.enrollments : null
  return { enrollments: mine ?? [], ready: mine !== null }
}
