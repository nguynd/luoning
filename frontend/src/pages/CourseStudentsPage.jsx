import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import client from '../api/client'
import Avatar from '../components/Avatar'
import ErrorAlert from '../components/ErrorAlert'
import Icon from '../components/Icon'
import InstructorCourseNav from '../components/InstructorCourseNav'
import Pagination from '../components/Pagination'
import ProgressBar from '../components/ProgressBar'
import { cardClass, inputClass, mutedTextClass } from '../styles'
import { isNotFoundError } from '../utils/errors'
import { formatDate, formatPrice } from '../utils/format'
import { parseIdParam } from '../utils/slug'
import NotFoundPage from './NotFoundPage'

const PAGE_SIZE = 20

// Diem cao nhat (thang 10) + so lan lam. Chua lam lan nao -> "—" (khac voi 0 diem).
// Mau theo muc diem de giang vien luot nhanh ai dang yeu: >= 8 xanh, < 5 do
function ScoreCell({ score, attempts }) {
  if (attempts === 0) {
    return <span className={mutedTextClass}>—</span>
  }
  // score null ma attempts > 0: dang lam do luot dau, chua co diem
  if (score == null) {
    return <span className="text-sm text-amber-700 dark:text-amber-300">Đang làm</span>
  }
  const tone = score >= 8
    ? 'bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200'
    : score >= 5
      ? 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-100'
      : 'bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200'
  return (
    <>
      <span className={`inline-block rounded-md px-2 py-0.5 font-semibold tabular-nums ${tone}`}>
        {score.toLocaleString('vi-VN')}
      </span>
      <span className={`mt-0.5 block text-xs ${mutedTextClass}`}>{attempts} lần làm</span>
    </>
  )
}

// Bang hoc vien cua 1 khoa (F3c): tim theo ten/email, tien do, diem giua ky / cuoi ky
function CourseStudentsPage() {
  const { courseId: courseParam } = useParams()
  const courseId = parseIdParam(courseParam)
  const [searchParams, setSearchParams] = useSearchParams()
  // Trang + tu khoa nam tren URL (?q=an&page=2) -> F5 hay Back van giu nguyen
  const page = Math.max(Number(searchParams.get('page')) || 0, 0)
  const query = searchParams.get('q') ?? ''
  const [course, setCourse] = useState(null)
  const [students, setStudents] = useState(null) // { key, data }: biet du lieu thuoc trang nao
  const [loadError, setLoadError] = useState(null)
  const [draft, setDraft] = useState(query) // chu dang go, chua dua len URL

  useEffect(() => {
    if (courseId === null) {
      return
    }
    client.get(`/courses/${courseId}`)
      .then((response) => setCourse(response.data))
      .catch((err) => setLoadError(err))
  }, [courseId])

  const key = `${courseId}-${query}-${page}`
  useEffect(() => {
    if (courseId === null) {
      return
    }
    const params = { page, size: PAGE_SIZE }
    if (query) {
      params.q = query
    }
    // API chi cho CHU khoa (khac thi 403)
    // Bo loc doi khi request cu chua ve (go "ngu" roi "nguyen"): response cu ve SAU se ghi de ket qua moi.
    // ignore: effect cu bi don (cleanup) -> ket qua cua no bi bo qua (cau 169, 203)
    let ignore = false
    client.get(`/courses/${courseId}/students`, { params })
      .then((response) => !ignore && setStudents({ key: `${courseId}-${query}-${page}`, data: response.data }))
      .catch((err) => !ignore && setLoadError(err))
    return () => {
      ignore = true
    }
  }, [courseId, query, page])

  // Debounce 300ms giong trang nguoi dung cua admin: go xong moi tim, 1 request thay vi moi phim 1 request
  useEffect(() => {
    const trimmed = draft.trim()
    if (trimmed === query) {
      return
    }
    const timer = setTimeout(() => setSearchParams(trimmed ? { q: trimmed } : {}, { replace: true }), 300)
    return () => clearTimeout(timer)
  })

  if (courseId === null || isNotFoundError(loadError) || loadError?.response?.status === 403) {
    return <NotFoundPage />
  }
  if (loadError) {
    return <main className="mx-auto max-w-5xl px-4 py-8"><ErrorAlert error={loadError} fallback="Không tải được danh sách học viên" /></main>
  }
  if (!course || course.id !== courseId) {
    return <main className={`mx-auto max-w-5xl px-4 py-8 ${mutedTextClass}`}>Đang tải...</main>
  }

  function handlePageChange(newPage) {
    const params = query ? { q: query } : {}
    if (newPage > 0) {
      params.page = String(newPage)
    }
    setSearchParams(params)
    window.scrollTo(0, 0)
  }

  // Doi trang: van hien bang cu (mo di) cho toi khi co du lieu moi, khong nhay ve "Dang tai"
  const data = students?.data
  const stale = students?.key !== key

  return (
    <InstructorCourseNav course={course}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Học viên</h2>
          <p className={`text-sm ${mutedTextClass}`}>
            {data ? `${data.totalElements} học viên${query ? ` khớp "${query}"` : ''}` : 'Đang tải...'}
          </p>
        </div>
        <label className="relative w-full sm:w-72">
          <span className="sr-only">Tìm học viên</span>
          <Icon name="search" className={`pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 ${mutedTextClass}`} />
          <input className={`${inputClass} mt-0! pl-9`} type="search" placeholder="Tìm theo tên hoặc email"
            value={draft} onChange={(event) => setDraft(event.target.value)} />
        </label>
      </div>

      {data && (
        <section className={`${cardClass} p-0! overflow-hidden ${stale ? 'opacity-60' : ''}`}>
          {data.content.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300">
                <Icon name={query ? 'search' : 'users'} />
              </span>
              <p className="font-medium">
                {query ? 'Không tìm thấy học viên phù hợp' : data.totalElements > 0 ? 'Trang này không có học viên' : 'Chưa có học viên nào'}
              </p>
              <p className={`text-sm ${mutedTextClass}`}>
                {query ? 'Thử từ khóa khác (tên hoặc email).' : 'Học viên sẽ xuất hiện ở đây khi đăng ký khóa học.'}
              </p>
            </div>
          ) : (
            // Bang rong hon man hinh dien thoai -> cuon ngang trong khung, khong vo layout trang
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className={`bg-slate-50 text-xs uppercase tracking-wide dark:bg-slate-900/40 ${mutedTextClass}`}>
                  <tr>
                    <th className="px-5 py-3 font-medium">Học viên</th>
                    <th className="px-3 py-3 font-medium">Đăng ký</th>
                    <th className="w-48 px-3 py-3 font-medium">Tiến độ</th>
                    <th className="px-3 py-3 font-medium">Giữa kỳ</th>
                    <th className="px-5 py-3 font-medium">Cuối kỳ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {data.content.map((student) => (
                    <tr key={student.userId} className="hover:bg-slate-50 dark:hover:bg-slate-900/30">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={student.fullName} src={student.avatarUrl} className="size-9 text-xs" />
                          <div className="min-w-0">
                            <span className="block font-medium wrap-anywhere">{student.fullName}</span>
                            <span className={`block text-xs wrap-anywhere ${mutedTextClass}`}>{student.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        {formatDate(student.enrolledAt)}
                        <span className={`block text-xs ${mutedTextClass}`}>{student.pricePaid > 0 ? formatPrice(student.pricePaid) : 'Miễn phí'}</span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <ProgressBar percent={student.progressPercent} />
                          <span className="w-10 text-right text-xs font-semibold tabular-nums">{student.progressPercent}%</span>
                        </div>
                        <span className={`mt-1 block text-xs ${mutedTextClass}`}>
                          {student.progressPercent >= 100 ? 'Đã hoàn thành' : `${student.completedLessons}/${student.totalLessons} bài`}
                        </span>
                      </td>
                      <td className="px-3 py-3"><ScoreCell score={student.midtermScore} attempts={student.midtermAttempts} /></td>
                      <td className="px-5 py-3"><ScoreCell score={student.finalScore} attempts={student.finalAttempts} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={handlePageChange} />}
    </InstructorCourseNav>
  )
}

export default CourseStudentsPage
