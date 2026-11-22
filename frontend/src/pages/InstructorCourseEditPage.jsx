import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import client from '../api/client'
import ErrorAlert from '../components/ErrorAlert'
import LessonManager from '../components/LessonManager'
import { useAuth } from '../context/AuthContext'
import useCategories from '../hooks/useCategories'
import { cardClass, inputClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import { STATUS_LABELS, statusBadgeClass } from '../utils/courseStatus'
import { isNotFoundError } from '../utils/errors'
import { courseUrl, parseIdParam } from '../utils/slug'
import NotFoundPage from './NotFoundPage'

const labelClass = 'mb-4 block text-sm font-semibold'

// Khop voi CourseService.INSTRUCTOR_TRANSITIONS o backend (backend van kiem tra lai).
// Giang vien KHONG tu xuat ban duoc: gui duyet -> admin duyet moi thanh PUBLISHED
const STATUS_ACTIONS = {
  DRAFT: [{ to: 'PENDING_REVIEW', label: 'Gửi duyệt' }],
  PENDING_REVIEW: [{ to: 'DRAFT', label: 'Rút lại để sửa' }],
  PUBLISHED: [{ to: 'ARCHIVED', label: 'Gỡ khóa học' }, { to: 'DRAFT', label: 'Chuyển về nháp' }],
  ARCHIVED: [{ to: 'PUBLISHED', label: 'Xuất bản lại' }],
}

// Khoa bi ADMIN go (ARCHIVED + co ly do): khong tu mo lai duoc, phai sua roi gui duyet lai
const TAKEN_DOWN_ACTIONS = [{ to: 'PENDING_REVIEW', label: 'Gửi duyệt lại' }]

// API tra ve khoa hoc -> gia tri cho form. Input khong nhan null -> doi thanh ''
function toForm(course) {
  return {
    title: course.title,
    subtitle: course.subtitle ?? '',
    description: course.description ?? '',
    price: course.price,
    category: course.category,
  }
}

// Trang giang vien sua thong tin chung cua 1 khoa (F2a).
// F2b them: anh bia, danh sach "ban se hoc duoc"/yeu cau/doi tuong; F2c: quan ly bai giang
function InstructorCourseEditPage() {
  const { courseId: courseParam } = useParams()
  const courseId = parseIdParam(courseParam)
  const { user } = useAuth()
  const categories = useCategories()

  const [course, setCourse] = useState(null)
  const [form, setForm] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [saveError, setSaveError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [savedAt, setSavedAt] = useState(null)
  const [statusError, setStatusError] = useState(null)
  const [changingStatus, setChangingStatus] = useState(false)
  const [lessonCount, setLessonCount] = useState(null) // LessonManager bao len; null = chua tai xong

  useEffect(() => {
    if (courseId === null) {
      return
    }
    client.get(`/courses/${courseId}`)
      .then((response) => {
        setCourse(response.data)
        setForm(toForm(response.data))
        setLoadError(null)
      })
      .catch((err) => setLoadError(err))
  }, [courseId])

  if (courseId === null || isNotFoundError(loadError)) {
    return <NotFoundPage />
  }
  if (loadError) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">
        <ErrorAlert error={loadError} fallback="Không tải được khóa học" />
      </main>
    )
  }
  if (!course || course.id !== courseId) {
    return <main className={`mx-auto max-w-3xl px-4 py-8 ${mutedTextClass}`}>Đang tải...</main>
  }
  // Khoa da xuat ban thi ai cung GET duoc -> giang vien khac mo URL nay van thay form.
  // An bang 404 (backend cung chan PUT bang 403, day chi la giao dien)
  if (user && course.instructorId !== user.id) {
    return <NotFoundPage />
  }

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
    setSavedAt(null) // sua tiep -> an chu "Da luu"
  }

  async function handleSave(event) {
    event.preventDefault()
    setSaveError(null)
    setSaving(true)
    try {
      // Khong gui learningOutcomes/requirements/targetAudience -> null -> backend giu nguyen (F2b moi sua)
      const response = await client.put(`/courses/${courseId}`, { ...form, price: Number(form.price) })
      setCourse(response.data)
      setForm(toForm(response.data))
      setSavedAt(new Date())
    } catch (err) {
      setSaveError(err)
    } finally {
      setSaving(false)
    }
  }

  async function handleStatus(newStatus) {
    setStatusError(null)
    setChangingStatus(true)
    try {
      const response = await client.put(`/courses/${courseId}/status`, { status: newStatus })
      // Chi cap nhat trang thai (+ ly do tu choi bi xoa khi gui lai), KHONG ghi de form:
      // giang vien co the dang sua do chua luu
      setCourse({ ...course, status: response.data.status, rejectionReason: response.data.rejectionReason })
    } catch (err) {
      setStatusError(err)
    } finally {
      setChangingStatus(false)
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link className="text-sm text-teal-700 hover:underline dark:text-teal-400" to="/instructor">
        ← Khóa học của tôi
      </Link>

      <div className="mt-3 mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold wrap-anywhere">{course.title}</h1>
        <Link className="text-sm text-teal-700 hover:underline dark:text-teal-400" to={courseUrl(course.id, course.title)}>
          Xem trang khóa học →
        </Link>
      </div>

      <section className={`mb-6 ${cardClass}`}>
        <div className="mb-3 flex items-center gap-3">
          <h2 className="text-lg font-semibold">Trạng thái</h2>
          <span className={statusBadgeClass(course.status)}>{STATUS_LABELS[course.status]}</span>
        </div>
        <p className={`mb-4 text-sm ${mutedTextClass}`}>
          {course.status === 'DRAFT' && 'Chỉ bạn thấy khóa học này. Gửi duyệt để admin kiểm tra; được duyệt thì khóa học được xuất bản.'}
          {course.status === 'PENDING_REVIEW' && 'Admin đang xem xét khóa học. Rút lại nếu bạn cần sửa thêm.'}
          {course.status === 'PUBLISHED' && 'Học viên đang tìm thấy và đăng ký được khóa học này.'}
          {course.status === 'ARCHIVED' && 'Khóa học bị ẩn khỏi danh sách. Học viên đã đăng ký vẫn học được.'}
        </p>
        {/* Bi tu choi (ve Nhap) hoac bi go (ARCHIVED) kem ly do -> sua theo roi gui lai (gui lai thi backend xoa ly do) */}
        {course.rejectionReason && (
          <div className="mb-4 rounded-lg bg-amber-50 p-4 text-amber-900 dark:bg-amber-950 dark:text-amber-200" role="alert">
            <p className="font-semibold">
              {course.status === 'ARCHIVED' ? 'Khóa học đã bị admin gỡ' : 'Khóa học chưa được duyệt'}
            </p>
            <p className="mt-1 whitespace-pre-line wrap-anywhere">{course.rejectionReason}</p>
          </div>
        )}
        <ErrorAlert error={statusError} fallback="Không đổi được trạng thái" />
        <div className="flex flex-wrap gap-3">
          {(course.status === 'ARCHIVED' && course.rejectionReason ? TAKEN_DOWN_ACTIONS : STATUS_ACTIONS[course.status])?.map((action) => (
            <button
              key={action.to}
              type="button"
              className={action.to === 'PUBLISHED' || action.to === 'PENDING_REVIEW' ? primaryButtonClass : secondaryButtonClass}
              // Gui duyet can >= 1 bai (backend cung tra 409) -> tat nut som, kem goi y ben duoi
              disabled={changingStatus || (action.to === 'PENDING_REVIEW' && lessonCount === 0)}
              onClick={() => handleStatus(action.to)}
            >
              {action.label}
            </button>
          ))}
        </div>
        {lessonCount === 0 && course.status !== 'PUBLISHED' && (
          <p className={`mt-3 text-sm ${mutedTextClass}`}>Thêm ít nhất 1 bài giảng (bên dưới) để gửi duyệt.</p>
        )}
      </section>

      <form className={cardClass} onSubmit={handleSave}>
        <h2 className="mb-4 text-lg font-semibold">Thông tin chung</h2>
        <ErrorAlert error={saveError} fallback="Không lưu được khóa học" />

        <label className={labelClass}>
          Tên khóa học
          <input className={inputClass} name="title" value={form.title} onChange={handleChange} maxLength={100} required />
        </label>

        <label className={labelClass}>
          Mô tả ngắn <span className={`font-normal ${mutedTextClass}`}>(hiện dưới tên khóa học)</span>
          <input className={inputClass} name="subtitle" value={form.subtitle} onChange={handleChange} maxLength={200} />
        </label>

        <label className={labelClass}>
          Mô tả chi tiết
          <textarea className={inputClass} name="description" rows={6} value={form.description} onChange={handleChange} maxLength={2000} />
          <span className={`mt-1 block text-right text-xs font-normal ${mutedTextClass}`}>{form.description.length}/2000</span>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>
            Lĩnh vực
            <select className={inputClass} name="category" value={form.category} onChange={handleChange}>
              {categories.map((item) => (
                <option key={item.code} value={item.code}>{item.label}</option>
              ))}
            </select>
          </label>

          <label className={labelClass}>
            Giá (VNĐ, 0 = miễn phí)
            <input className={inputClass} type="number" name="price" min={0} step={1000} value={form.price} onChange={handleChange} required />
          </label>
        </div>

        <div className="flex items-center gap-4">
          <button className={primaryButtonClass} type="submit" disabled={saving}>
            {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
          </button>
          {savedAt && <span className="text-sm text-teal-700 dark:text-teal-400" role="status">Đã lưu ✓</span>}
        </div>
      </form>

      {/* setLessonCount la ham setter cua React: khong doi giua cac lan render -> effect trong LessonManager khong chay thua */}
      <LessonManager courseId={courseId} onLessonsChange={setLessonCount} />
    </main>
  )
}

export default InstructorCourseEditPage
