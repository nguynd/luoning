import { useEffect, useState } from 'react'
import { Navigate, useLocation, useParams } from 'react-router-dom'
import client from '../api/client'
import ErrorAlert from '../components/ErrorAlert'
import { useAuth } from '../context/AuthContext'
import { mutedTextClass } from '../styles'
import { parseIdParam } from '../utils/slug'
import NotFoundPage from './NotFoundPage'

// /courses/11/learn?tab=qna&question=5 -> chuyen tiep toi BAI DANG HOC cua khoa, giu nguyen ?tab=...
// Link trong thong bao luu trong DB nen chi tro toi KHOA, khong toi bai cu the (bai co the bi xoa / doi
// thu tu sau nay). Trang nay chon bai luc bam:
// - hoc vien: bai dang hoc do (resumeLessonId cua tien do); hoc xong het -> bai 1
// - giang vien / admin / loi tien do: bai 1
function LearnRedirectPage() {
  const { courseId: courseParam } = useParams()
  const courseId = parseIdParam(courseParam)
  const location = useLocation()
  // Doi auth nap xong: F5 luc user chua nap -> tuong la khach -> hoc vien bi dua ve bai 1 thay vi bai dang hoc
  const { user, loading: authLoading } = useAuth()
  const [target, setTarget] = useState(null) // { courseId, lessonId } - lessonId null: khoa chua co bai
  const [error, setError] = useState(null)

  useEffect(() => {
    if (courseId === null || authLoading) {
      return
    }
    let ignore = false
    const progressRequest = user?.role === 'STUDENT'
      ? client.get(`/courses/${courseId}/progress`).then((response) => response.data).catch(() => null)
      : Promise.resolve(null)
    Promise.all([client.get(`/courses/${courseId}/lessons`), progressRequest])
      .then(([lessonsResponse, progress]) => {
        if (ignore) {
          return
        }
        const lessons = lessonsResponse.data
        const lessonId = progress?.resumeLessonId ?? lessons[0]?.id ?? null
        setTarget({ courseId, lessonId })
      })
      .catch((err) => {
        if (!ignore) {
          setError(err)
        }
      })
    return () => {
      ignore = true
    }
  }, [courseId, user, authLoading])

  if (courseId === null) {
    return <NotFoundPage />
  }
  if (error) {
    return <main className="mx-auto max-w-5xl px-4 py-8"><ErrorAlert error={error} fallback="Không mở được khóa học" /></main>
  }
  if (target?.courseId !== courseId) {
    return <main className={`mx-auto max-w-5xl px-4 py-8 ${mutedTextClass}`}>Đang mở khóa học...</main>
  }
  // replace: nut Back khong quay lai trang trung gian nay (neu khong se bi day toi lai ngay)
  if (target.lessonId === null) {
    return <Navigate to={`/courses/${courseParam}`} replace />
  }
  return <Navigate to={`/courses/${courseParam}/lessons/${target.lessonId}${location.search}`} replace />
}

export default LearnRedirectPage
