import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import client from '../api/client'
import CourseCard from '../components/CourseCard'
import ErrorAlert from '../components/ErrorAlert'
import ProgressBar from '../components/ProgressBar'
import { cardClass, mutedTextClass, primaryButtonClass } from '../styles'
import { formatDate, formatPrice } from '../utils/format'
import { learnAction } from '../utils/progress'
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
          <Link className={`inline-block ${primaryButtonClass}`} to="/courses">Khám phá khóa học</Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {enrollments?.map((enrollment) => {
          const basePath = courseUrl(enrollment.courseId, enrollment.courseTitle)
          // API enrollment dung ten progressPercent -> doi ve dang chung ma learnAction can
          const action = learnAction(basePath, { ...enrollment, percent: enrollment.progressPercent })
          return (
            // Bam the -> vao thang bai dang hoc (giong Udemy). Khoa chua co bai -> ve trang khoa hoc
            <CourseCard
              key={enrollment.id}
              to={action.to ?? basePath}
              title={enrollment.courseTitle}
              thumbnailUrl={enrollment.thumbnailUrl}
              instructorName={enrollment.instructorName}
            >
              {enrollment.totalLessons > 0 && (
                <div className="mb-3">
                  <ProgressBar percent={enrollment.progressPercent} />
                  <p className={`mt-1.5 text-sm ${mutedTextClass}`}>
                    {enrollment.courseCompleted ? 'Đã hoàn thành ✓' : `${enrollment.progressPercent}% hoàn thành`}
                    {' · '}{enrollment.completedLessons}/{enrollment.totalLessons} bài
                  </p>
                </div>
              )}
              <p className={`text-sm ${mutedTextClass}`}>
                Đã thanh toán: {formatPrice(enrollment.pricePaid)} · Ngày {formatDate(enrollment.enrolledAt)}
              </p>
              {/* Ca the da la link -> khong long them <Link> ben trong (HTML khong cho <a> trong <a>) */}
              <p className={`mt-2 font-semibold ${action.to ? 'text-teal-700 dark:text-teal-400' : mutedTextClass}`}>
                {action.label}{action.to && ' →'}
              </p>
            </CourseCard>
          )
        })}
      </div>
    </main>
  )
}

export default MyCoursesPage
