import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import client from '../api/client'
import ErrorAlert from '../components/ErrorAlert'
import { cardClass, mutedTextClass, primaryButtonClass } from '../styles'
import { formatDate, formatPrice } from '../utils/format'

// Cac khoa hoc vien da dang ky (route nay chi danh cho STUDENT, xem App.jsx)
function MyCoursesPage() {
  const [enrollments, setEnrollments] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    client.get('/enrollments/me')
      .then((response) => setEnrollments(response.data))
      .catch((err) => setError(err))
  }, [])

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-6 text-3xl font-bold">Khóa học của tôi</h1>

      <ErrorAlert error={error} fallback="Không tải được danh sách khóa học của bạn" />

      {!enrollments && !error && <p className={`${cardClass} ${mutedTextClass}`}>Đang tải...</p>}

      {enrollments?.length === 0 && (
        <div className={`${cardClass} text-center`}>
          <p className={`mb-4 ${mutedTextClass}`}>Bạn chưa đăng ký khóa học nào.</p>
          <Link className={`inline-block ${primaryButtonClass}`} to="/">Khám phá khóa học</Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {enrollments?.map((enrollment) => (
          <article className={`flex flex-col ${cardClass} p-5`} key={enrollment.id}>
            <h2 className="mb-2 text-lg font-semibold wrap-anywhere">
              <Link className="hover:underline" to={`/courses/${enrollment.courseId}`}>{enrollment.courseTitle}</Link>
            </h2>
            <p className={`mb-4 ${mutedTextClass}`}>Giảng viên: {enrollment.instructorName}</p>
            <p className={`mb-4 ${mutedTextClass}`}>
              Giá: {formatPrice(enrollment.pricePaid)}
            </p>
            <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-200 pt-3 text-sm dark:border-slate-700">
              <span className={mutedTextClass}>Đăng ký ngày {formatDate(enrollment.enrolledAt)}</span>
              <Link className="font-semibold text-teal-700 hover:underline dark:text-teal-400" to={`/courses/${enrollment.courseId}`}>
                Vào học →
              </Link>
            </div>
          </article>
        ))}
      </div>
    </main>
  )
}

export default MyCoursesPage
