import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import client from '../api/client'
import ErrorAlert from '../components/ErrorAlert'
import { useAuth } from '../context/AuthContext'
import useLessonProgress from '../hooks/useLessonProgress'
import { cardClass, mutedTextClass, primaryButtonClass } from '../styles'
import { isNotFoundError } from '../utils/errors'
import { parseIdParam } from '../utils/slug'
import { formatDuration } from '../utils/format'
import NotFoundPage from './NotFoundPage'

const linkClass = 'text-teal-700 hover:underline dark:text-teal-400'

function LessonPage() {
  // courseParam = "22-mang-may-tinh-co-ban": goi API bang so 22, tao link bang nguyen chuoi (giu phan chu de doc)
  const { courseId: courseParam, lessonId } = useParams()
  const courseId = parseIdParam(courseParam)
  const coursePath = `/courses/${courseParam}`
  const location = useLocation()
  const [lesson, setLesson] = useState(null)
  const [lessons, setLessons] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    if (courseId === null) {
      return
    }
    Promise.all([
      client.get(`/courses/${courseId}/lessons/${lessonId}`),
      client.get(`/courses/${courseId}/lessons`),
    ])
      .then(([lessonResponse, lessonsResponse]) => {
        setLesson(lessonResponse.data)
        setLessons(lessonsResponse.data)
        setError(null)
      })
      .catch((err) => setError(err))
  }, [courseId, lessonId])

  // Chi luu tien do cho HOC VIEN da dang ky (fullAccess). Giang vien/admin cung co fullAccess
  // nhung khong co enrollment -> API tra 403, nen loc bang role.
  // Hook phai goi TRUOC cac lenh return ben duoi (quy tac cua hook: moi lan render goi cung thu tu)
  const { user } = useAuth()
  const trackProgress = user?.role === 'STUDENT' && lesson?.id === Number(lessonId) && lesson.fullAccess
  const { videoRef, handlers: progressHandlers, completedIds } = useLessonProgress(courseId, lessonId, trackProgress)

  // Bai/khoa khong ton tai, id sai kieu, bai khong thuoc khoa nay -> trang 404.
  // 401 (chua dang nhap) va 403 (chua dang ky) KHONG phai 404: bai co that, chi la chua duoc xem
  if (courseId === null || isNotFoundError(error)) {
    return <NotFoundPage />
  }

  if (error) {
    // 401: khach mo bai khong phai preview -> moi dang nhap, xong quay lai dung bai nay
    const needLogin = error.response?.status === 401
    return (
      <main className="mx-auto max-w-5xl px-4 py-8">
        <ErrorAlert error={error} fallback="Không tải được bài giảng" />
        <div className="flex gap-4">
          {needLogin && (
            <Link className={primaryButtonClass} to="/login" state={{ from: location }}>Đăng nhập</Link>
          )}
          <Link className={`self-center ${linkClass}`} to={coursePath}>← Về trang khóa học</Link>
        </div>
      </main>
    )
  }

  // Khi chuyen bai, lesson cu van con cho toi khi bai moi tai xong
  if (!lesson || lesson.id !== Number(lessonId)) {
    return <main className={`mx-auto max-w-5xl px-4 py-8 ${mutedTextClass}`}>Đang tải...</main>
  }

  // Dang xem thu: chi cac bai preview la mo duoc
  const canOpen = (item) => lesson.fullAccess || item.preview
  const openable = lessons.filter(canOpen)
  const position = openable.findIndex((item) => item.id === lesson.id)
  const previous = openable[position - 1]
  const next = openable[position + 1]

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[1fr_300px]">
      <div>
        <Link className={`text-sm ${linkClass}`} to={coursePath}>← Về trang khóa học</Link>

        {!lesson.fullAccess && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-amber-50 p-4 text-amber-900 dark:bg-amber-950 dark:text-amber-200">
            <span>Bạn đang xem thử. Đăng ký khóa học để xem toàn bộ {lessons.length} bài.</span>
            <Link className={primaryButtonClass} to={coursePath}>Xem khóa học</Link>
          </div>
        )}

        <div className="mt-4 overflow-hidden rounded-lg bg-black">
          {lesson.videoUrl ? (
            // key giup trinh duyet tai lai video khi chuyen sang bai khac
            <video
              key={lesson.id}
              ref={videoRef}
              className="aspect-video w-full"
              src={lesson.videoUrl}
              controls
              {...progressHandlers}
            />
          ) : (
            <p className="flex aspect-video items-center justify-center text-slate-300">Bài này chưa có video</p>
          )}
        </div>

        <h1 className="mt-4 text-2xl font-bold wrap-anywhere">{lesson.orderIndex}. {lesson.title}</h1>

        <div className="mt-6 flex justify-between gap-4">
          {previous ? (
            <Link className={linkClass} to={`${coursePath}/lessons/${previous.id}`}>← Bài trước</Link>
          ) : <span />}
          {next && (
            <Link className={linkClass} to={`${coursePath}/lessons/${next.id}`}>Bài tiếp theo →</Link>
          )}
        </div>
      </div>

      <aside className={`h-fit ${cardClass}`}>
        <h2 className="mb-3 font-semibold">Danh sách bài</h2>
        <ol className="space-y-1 text-sm">
          {lessons.map((item) => {
            const label = (
              <>
                <span>
                  {/* Cot check co dinh: bai chua xong cung giu cho trong -> ten bai thang hang */}
                  <span className="inline-block w-5 text-teal-700 dark:text-teal-400" aria-label={completedIds.has(item.id) ? 'Đã học xong' : undefined}>
                    {completedIds.has(item.id) ? '✓' : ''}
                  </span>
                  {item.orderIndex}. {item.title}
                  {!lesson.fullAccess && item.preview && item.id !== lesson.id && (
                    <span className="ml-2 rounded bg-teal-100 px-1.5 py-0.5 text-xs text-teal-800 dark:bg-teal-900 dark:text-teal-200">Xem thử</span>
                  )}
                </span>
                <span className={`whitespace-nowrap ${mutedTextClass}`}>
                  {canOpen(item) ? formatDuration(item.durationSeconds) : '🔒'}
                </span>
              </>
            )
            const rowClass = 'flex justify-between gap-2 rounded-md px-2 py-1.5'

            // Bai bi khoa: chi hien ten, khong bam duoc
            if (!canOpen(item)) {
              return <li key={item.id} className={`${rowClass} ${mutedTextClass}`}>{label}</li>
            }
            return (
              <li key={item.id}>
                <Link
                  className={`${rowClass} hover:bg-slate-100 dark:hover:bg-slate-700 ${item.id === lesson.id ? 'bg-teal-50 font-semibold text-teal-800 dark:bg-teal-950 dark:text-teal-300' : ''
                    }`}
                  to={`${coursePath}/lessons/${item.id}`}
                >
                  {label}
                </Link>
              </li>
            )
          })}
        </ol>
      </aside>
    </main>
  )
}

export default LessonPage
