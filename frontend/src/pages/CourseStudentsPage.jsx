import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import client from '../api/client'
import ErrorAlert from '../components/ErrorAlert'
import InstructorCourseNav from '../components/InstructorCourseNav'
import Pagination from '../components/Pagination'
import ProgressBar from '../components/ProgressBar'
import { cardClass, mutedTextClass } from '../styles'
import { isNotFoundError } from '../utils/errors'
import { formatDate, formatPrice } from '../utils/format'
import { parseIdParam } from '../utils/slug'
import NotFoundPage from './NotFoundPage'

const PAGE_SIZE = 20

// Diem cao nhat (thang 10) + so lan lam. Chua lam lan nao -> "—" (khac voi 0 diem)
function ScoreCell({ score, attempts }) {
  if (attempts === 0) {
    return <span className={mutedTextClass}>—</span>
  }
  return (
    <>
      {/* score null ma attempts > 0: dang lam do luot dau, chua co diem */}
      <span className="font-semibold">{score == null ? 'Đang làm' : score.toLocaleString('vi-VN')}</span>
      <span className={`block text-xs ${mutedTextClass}`}>{attempts} lần</span>
    </>
  )
}

// Bang hoc vien cua 1 khoa (F3c): tien do, diem giua ky / cuoi ky
function CourseStudentsPage() {
  const { courseId: courseParam } = useParams()
  const courseId = parseIdParam(courseParam)
  const [searchParams, setSearchParams] = useSearchParams()
  // Trang hien tai nam tren URL (?page=2) -> F5 hay Back van o dung trang
  const page = Math.max(Number(searchParams.get('page')) || 0, 0)
  const [course, setCourse] = useState(null)
  const [students, setStudents] = useState(null) // { key, data }: biet du lieu thuoc trang nao
  const [loadError, setLoadError] = useState(null)

  useEffect(() => {
    if (courseId === null) {
      return
    }
    client.get(`/courses/${courseId}`)
      .then((response) => setCourse(response.data))
      .catch((err) => setLoadError(err))
  }, [courseId])

  const key = `${courseId}-${page}`
  useEffect(() => {
    if (courseId === null) {
      return
    }
    // API chi cho CHU khoa (khac thi 403)
    client.get(`/courses/${courseId}/students`, { params: { page, size: PAGE_SIZE } })
      .then((response) => setStudents({ key: `${courseId}-${page}`, data: response.data }))
      .catch((err) => setLoadError(err))
  }, [courseId, page])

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
    setSearchParams(newPage > 0 ? { page: String(newPage) } : {})
    window.scrollTo(0, 0)
  }

  // Doi trang: van hien bang cu (mo di) cho toi khi co du lieu moi, khong nhay ve "Dang tai"
  const data = students?.data
  const stale = students?.key !== key

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <InstructorCourseNav course={course} />
      {!data && <p className={mutedTextClass}>Đang tải...</p>}
      {data && (
        <section className={`${cardClass} ${stale ? 'opacity-60' : ''}`}>
          <h2 className="mb-4 text-lg font-semibold">Học viên ({data.totalElements})</h2>
          {data.totalElements === 0 && <p className={mutedTextClass}>Chưa có học viên nào đăng ký khóa này.</p>}
          {/* ?page=99 go tay tren URL: co hoc vien nhung trang nay rong */}
          {data.totalElements > 0 && data.content.length === 0 && <p className={mutedTextClass}>Trang này không có học viên.</p>}
          {data.content.length > 0 && (
            // Bang rong hon man hinh dien thoai -> cuon ngang trong khung, khong vo layout trang
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className={`border-b border-slate-200 dark:border-slate-700 ${mutedTextClass}`}>
                  <tr>
                    <th className="py-2 pr-4 font-medium">Học viên</th>
                    <th className="py-2 pr-4 font-medium">Đăng ký</th>
                    <th className="w-40 py-2 pr-4 font-medium">Tiến độ</th>
                    <th className="py-2 pr-4 font-medium">Giữa kỳ</th>
                    <th className="py-2 font-medium">Cuối kỳ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {data.content.map((student) => (
                    <tr key={student.userId} className="align-top">
                      <td className="py-3 pr-4">
                        <span className="block font-medium wrap-anywhere">{student.fullName}</span>
                        <span className={`block text-xs wrap-anywhere ${mutedTextClass}`}>{student.email}</span>
                      </td>
                      <td className="py-3 pr-4">
                        {formatDate(student.enrolledAt)}
                        <span className={`block text-xs ${mutedTextClass}`}>{formatPrice(student.pricePaid)}</span>
                      </td>
                      <td className="py-3 pr-4">
                        <ProgressBar percent={student.progressPercent} />
                        <span className={`mt-1 block text-xs ${mutedTextClass}`}>
                          {student.progressPercent}% · {student.completedLessons}/{student.totalLessons} bài
                        </span>
                      </td>
                      <td className="py-3 pr-4"><ScoreCell score={student.midtermScore} attempts={student.midtermAttempts} /></td>
                      <td className="py-3"><ScoreCell score={student.finalScore} attempts={student.finalAttempts} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination page={data.page} totalPages={data.totalPages} onChange={handlePageChange} />
        </section>
      )}
    </main>
  )
}

export default CourseStudentsPage
