import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import client from '../api/client'
import Avatar from '../components/Avatar'
import CourseThumbnail from '../components/CourseThumbnail'
import ErrorAlert from '../components/ErrorAlert'
import Icon from '../components/Icon'
import ReasonForm from '../components/ReasonForm'
import { cardClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import { formatDate, formatPrice, formatTimeAgo, formatTotalDuration } from '../utils/format'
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
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <h1 className="flex items-center gap-3 text-3xl font-bold">
          Duyệt khóa học
          {courses?.length > 0 && <span className="rounded-full bg-sky-100 px-3 py-0.5 text-base font-semibold text-sky-800 dark:bg-sky-950 dark:text-sky-200">{courses.length}</span>}
        </h1>
        <p className={mutedTextClass}>
          Khóa gửi trước nằm trên. Xem nội dung trước khi duyệt; từ chối thì khóa về nháp và giảng viên thấy lý do để sửa.
        </p>
      </div>

      <ErrorAlert error={loadError} fallback="Không tải được danh sách chờ duyệt" />
      <ErrorAlert error={actionError} fallback="Không xử lý được khóa học" />

      {!courses && !loadError && <p className={`${cardClass} ${mutedTextClass}`}>Đang tải...</p>}
      {courses?.length === 0 && (
        <div className={`${cardClass} py-12 text-center`}>
          <Icon name="success" className="mb-3 text-4xl text-teal-600 dark:text-teal-400" />
          <p className="font-semibold">Đã duyệt hết</p>
          <p className={`text-sm ${mutedTextClass}`}>Không có khóa học nào đang chờ.</p>
        </div>
      )}

      <ul className="space-y-4">
        {courses?.map((course) => (
          <li key={course.id} className={`${cardClass} p-0! overflow-hidden`}>
            <div className="grid gap-0 md:grid-cols-[16rem_minmax(0,1fr)]">
              {/* Anh 16:9 tu tinh chieu ngang theo chieu cao -> tran sang cot ben canh. Boc khung cat phan thua;
                  man hinh rong: anh phu kin o (w-full h-full, bo ty le 16:9) */}
              <div className="overflow-hidden md:relative">
                <CourseThumbnail className="md:absolute md:inset-0 md:h-full md:w-full md:aspect-auto md:object-cover"
                  url={course.thumbnailUrl} title={course.title} category={course.category} />
              </div>
              <div className="flex min-w-0 flex-col p-5">
                <p className="text-xs font-semibold tracking-wide text-teal-700 uppercase dark:text-teal-400">{course.categoryLabel}</p>
                <h2 className="text-lg font-semibold wrap-anywhere">{course.title}</h2>
                {course.subtitle && <p className={`line-clamp-2 text-sm ${mutedTextClass}`}>{course.subtitle}</p>}

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                  <span className="flex items-center gap-2">
                    <Avatar name={course.instructorName} src={course.instructorAvatarUrl} className="size-6 text-[10px]" />
                    {course.instructorName}
                  </span>
                  <span className={mutedTextClass}><Icon name="book" className="mr-1" />{course.stats?.lessonCount ?? 0} bài</span>
                  {course.stats?.totalDurationSeconds > 0 && (
                    <span className={mutedTextClass}><Icon name="clock" className="mr-1" />{formatTotalDuration(course.stats.totalDurationSeconds)}</span>
                  )}
                  <span className="font-semibold">{formatPrice(course.price)}</span>
                  <span className={mutedTextClass} title={formatDate(course.submittedAt)}>Gửi {formatTimeAgo(course.submittedAt)}</span>
                </div>

                <div className="mt-4 flex flex-wrap items-start gap-3 border-t border-slate-200 pt-4 dark:border-slate-700">
                  <button className={primaryButtonClass} type="button" disabled={busyId === course.id} onClick={() => approve(course.id)}>
                    <Icon name="check" className="mr-1.5" />Duyệt và xuất bản
                  </button>
                  {/* Tab moi: xem xong quay lai dung danh sach nay */}
                  <Link className={`${secondaryButtonClass} py-2.5!`} to={courseUrl(course.id, course.title)} target="_blank">
                    <Icon name="external-link" className="mr-1.5" />Xem nội dung
                  </Link>
                  <ReasonForm
                    buttonLabel="Từ chối"
                    buttonClassName="py-2.5!"
                    confirmLabel="Xác nhận từ chối"
                    placeholder="Ví dụ: Video bài 2 không có tiếng"
                    onSubmit={(reason) => reject(course.id, reason)}
                  />
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </main>
  )
}

export default AdminReviewPage
