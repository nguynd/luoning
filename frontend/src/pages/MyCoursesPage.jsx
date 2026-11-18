import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import client from '../api/client'
import CourseCard from '../components/CourseCard'
import ErrorAlert from '../components/ErrorAlert'
import { cardClass, mutedTextClass, primaryButtonClass } from '../styles'
import { formatDate, formatPrice } from '../utils/format'
import { courseUrl } from '../utils/slug'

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
          <CourseCard
            key={enrollment.id}
            to={courseUrl(enrollment.courseId, enrollment.courseTitle)}
            title={enrollment.courseTitle}
            thumbnailUrl={enrollment.thumbnailUrl}
            instructorName={enrollment.instructorName}
          >
            <p className={`text-sm ${mutedTextClass}`}>
              Đã thanh toán: {formatPrice(enrollment.pricePaid)} · Ngày {formatDate(enrollment.enrolledAt)}
            </p>
            {/* Ca the da la link -> khong long them <Link> ben trong (HTML khong cho <a> trong <a>) */}
            <p className="mt-2 font-semibold text-teal-700 dark:text-teal-400">Vào học →</p>
          </CourseCard>
        ))}
      </div>
    </main>
  )
}

export default MyCoursesPage
