import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import client from '../api/client'
import ErrorAlert from '../components/ErrorAlert'
import ReasonForm from '../components/ReasonForm'
import { cardClass, mutedTextClass, primaryButtonClass } from '../styles'
import { formatDate, formatPrice, formatTotalDuration } from '../utils/format'
import { courseUrl } from '../utils/slug'

// Hang cho duyet cua admin: gui truoc nam tren (backend sap theo submittedAt)
function AdminReviewPage() {
  const [courses, setCourses] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [busyId, setBusyId] = useState(null)

  useEffect(() => {
    // size 50: hang cho cua do an it, khong can phan trang o giao dien
    client.get('/admin/courses/pending', { params: { size: 50 } })
      .then((response) => setCourses(response.data.content))
      .catch((err) => setLoadError(err))
  }, [])

  // Duyet/tu choi xong -> bo khoa khoi danh sach, khong can tai lai ca trang.
  // 409 (admin khac da xu ly, giang vien vua rut lai) -> cung bo khoi danh sach, kem thong bao
  async function handle(courseId, request) {
    setActionError(null)
    setBusyId(courseId)
    try {
      await request()
      setCourses((prev) => prev.filter((course) => course.id !== courseId))
    } catch (err) {
      setActionError(err)
      if (err.response?.status === 409) {
        setCourses((prev) => prev.filter((course) => course.id !== courseId))
      }
    } finally {
      setBusyId(null)
    }
  }

  const approve = (id) => handle(id, () => client.put(`/admin/courses/${id}/approve`))
  const reject = (id, reason) => handle(id, () => client.put(`/admin/courses/${id}/reject`, { reason }))

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-1 text-3xl font-bold">Duyệt khóa học</h1>
      <p className={`mb-6 ${mutedTextClass}`}>
        Xem nội dung trước khi duyệt. Từ chối thì khóa học về nháp, giảng viên thấy lý do để sửa.
      </p>

      <ErrorAlert error={loadError} fallback="Không tải được danh sách chờ duyệt" />
      <ErrorAlert error={actionError} fallback="Không xử lý được khóa học" />

      {!courses && !loadError && <p className={`${cardClass} ${mutedTextClass}`}>Đang tải...</p>}
      {courses?.length === 0 && <p className={`${cardClass} ${mutedTextClass}`}>Không có khóa học nào chờ duyệt.</p>}

      <ul className="space-y-4">
        {courses?.map((course) => (
          <li key={course.id} className={cardClass}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold tracking-wide text-teal-700 uppercase dark:text-teal-400">
                  {course.categoryLabel}
                </p>
                <h2 className="text-lg font-semibold wrap-anywhere">{course.title}</h2>
                <p className={`text-sm ${mutedTextClass}`}>
                  {course.instructorName} · {formatPrice(course.price)} · {course.stats?.lessonCount ?? 0} bài
                  {course.stats?.totalDurationSeconds > 0 && ` · ${formatTotalDuration(course.stats.totalDurationSeconds)}`}
                  {' · '}gửi ngày {formatDate(course.submittedAt)}
                </p>
              </div>
              {/* Tab moi: xem xong quay lai dung danh sach nay */}
              <Link
                className="text-sm whitespace-nowrap text-teal-700 hover:underline dark:text-teal-400"
                to={courseUrl(course.id, course.title)}
                target="_blank"
              >
                Xem nội dung ↗
              </Link>
            </div>

            <div className="mt-4 flex flex-wrap items-start gap-3">
              <button
                className={primaryButtonClass}
                type="button"
                disabled={busyId === course.id}
                onClick={() => approve(course.id)}
              >
                Duyệt và xuất bản
              </button>
              <ReasonForm
                buttonLabel="Từ chối"
                confirmLabel="Xác nhận từ chối"
                placeholder="Ví dụ: Video bài 2 không có tiếng"
                onSubmit={(reason) => reject(course.id, reason)}
              />
            </div>
          </li>
        ))}
      </ul>
    </main>
  )
}

export default AdminReviewPage
