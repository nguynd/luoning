import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import client from '../api/client'
import ErrorAlert from '../components/ErrorAlert'
import Icon from '../components/Icon'
import InstructorCourseNav from '../components/InstructorCourseNav'
import LessonManager from '../components/LessonManager'
import ListEditor from '../components/ListEditor'
import ThumbnailUploader from '../components/ThumbnailUploader'
import { useAuth } from '../context/AuthContext'
import useCategories from '../hooks/useCategories'
import { cardClass, inputClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import { STATUS_LABELS, statusBadgeClass } from '../utils/courseStatus'
import { isNotFoundError } from '../utils/errors'
import { parseIdParam } from '../utils/slug'
import NotFoundPage from './NotFoundPage'

const labelClass = 'mb-4 block text-sm font-semibold'
const sectionTitleClass = 'mb-1 text-lg font-semibold'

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
    // API tra mang (backend tach tu cot text theo dong). Khoa cu chua co -> []
    learningOutcomes: course.learningOutcomes ?? [],
    requirements: course.requirements ?? [],
    targetAudience: course.targetAudience ?? [],
  }
}

// Trang giang vien sua 1 khoa: trang thai + duyet, thong tin chung (F2a), anh bia va 3 danh sach (F2b),
// bai giang (F2c, LessonManager)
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
    setField(event.target.name, event.target.value)
  }

  // Dung chung cho o nhap thuong (handleChange) va ListEditor (tra ve ca mang moi)
  function setField(name, value) {
    setForm({ ...form, [name]: value })
    setSavedAt(null) // sua tiep -> an chu "Da luu"
  }

  async function handleSave(event) {
    event.preventDefault()
    setSaveError(null)
    setSaving(true)
    try {
      // Gui ca 3 danh sach (mang). Mang rong = xoa het; muc rong backend tu bo (joinLines)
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

  // Form khac ban da luu? (so sanh JSON cua 2 object cung cau truc) -> hien thanh "Luu" dinh duoi man hinh
  const dirty = JSON.stringify(form) !== JSON.stringify(toForm(course))
  const statusActions = course.status === 'ARCHIVED' && course.rejectionReason ? TAKEN_DOWN_ACTIONS : STATUS_ACTIONS[course.status]

  return (
    <InstructorCourseNav course={course}>
      {/* 2 cot tren man hinh rong: noi dung ben trai, trang thai + danh sach kiem tra ben phai (dinh khi cuon) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="space-y-6">
          <form id="course-form" className="space-y-6" onSubmit={handleSave}>
            <ErrorAlert error={saveError} fallback="Không lưu được khóa học" />

            <section className={cardClass}>
              <h2 className={sectionTitleClass}>Thông tin cơ bản</h2>
              <p className={`mb-5 text-sm ${mutedTextClass}`}>Hiện ở đầu trang khóa học và trên thẻ khóa học khi học viên tìm kiếm.</p>
              <label className={labelClass}>
                Tên khóa học
                <input className={inputClass} name="title" value={form.title} onChange={handleChange} maxLength={100} required />
                <CharCount value={form.title} max={100} />
              </label>
              <label className={labelClass}>
                Mô tả ngắn <span className={`font-normal ${mutedTextClass}`}>(một câu, hiện dưới tên khóa học)</span>
                <input className={inputClass} name="subtitle" value={form.subtitle} onChange={handleChange} maxLength={200} />
                <CharCount value={form.subtitle} max={200} />
              </label>
              <label className={labelClass}>
                Mô tả chi tiết
                <textarea className={inputClass} name="description" rows={8} value={form.description} onChange={handleChange} maxLength={2000} />
                <CharCount value={form.description} max={2000} />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={`${labelClass} mb-0!`}>
                  Lĩnh vực
                  <select className={inputClass} name="category" value={form.category} onChange={handleChange}>
                    {categories.map((item) => (
                      <option key={item.code} value={item.code}>{item.label}</option>
                    ))}
                  </select>
                </label>
                <label className={`${labelClass} mb-0!`}>
                  Giá (VNĐ, 0 = miễn phí)
                  <input className={inputClass} type="number" name="price" min={0} step={1000} value={form.price} onChange={handleChange} required />
                </label>
              </div>
            </section>

            <section className={cardClass}>
              <h2 className={sectionTitleClass}>Ảnh bìa</h2>
              <p className={`mb-5 text-sm ${mutedTextClass}`}>Lưu ngay khi chọn ảnh, không cần bấm "Lưu thay đổi".</p>
              {/* Anh bia luu NGAY khi chon (API rieng). Chi cap nhat thumbnailUrl, khong dung toi form dang sua do */}
              <ThumbnailUploader
                course={course}
                onChange={(updated) => setCourse({ ...course, thumbnailUrl: updated.thumbnailUrl })}
              />
            </section>

            <section className={cardClass}>
              <h2 className={sectionTitleClass}>Học viên của bạn</h2>
              <p className={`mb-5 text-sm ${mutedTextClass}`}>Giúp học viên biết khóa học có hợp với mình không, trước khi đăng ký.</p>
              <ListEditor
                label="Học viên sẽ học được gì"
                hint="Mỗi mục một kết quả cụ thể, ví dụ: Tự xây dựng REST API với Spring Boot."
                placeholder="Ví dụ: Hiểu mô hình OSI 7 tầng"
                items={form.learningOutcomes}
                onChange={(items) => setField('learningOutcomes', items)}
              />
              <ListEditor
                label="Yêu cầu"
                hint="Kiến thức hoặc công cụ cần có trước khi học."
                placeholder="Ví dụ: Biết lập trình cơ bản"
                items={form.requirements}
                onChange={(items) => setField('requirements', items)}
              />
              <ListEditor
                label="Khóa học này dành cho ai"
                placeholder="Ví dụ: Sinh viên năm 2 ngành CNTT"
                items={form.targetAudience}
                onChange={(items) => setField('targetAudience', items)}
              />
            </section>

            {/* Thanh luu dinh o day man hinh khi co thay doi chua luu (giong Udemy): cuon toi dau cung bam duoc */}
            {(dirty || savedAt) && (
              <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-end gap-3 rounded-lg border border-slate-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-800/95">
                {dirty ? (
                  <>
                    <span className={`mr-auto text-sm ${mutedTextClass}`}>Bạn có thay đổi chưa lưu</span>
                    <button className={secondaryButtonClass} type="button" disabled={saving} onClick={() => setForm(toForm(course))}>Hoàn tác</button>
                    <button className={primaryButtonClass} type="submit" disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu thay đổi'}</button>
                  </>
                ) : (
                  <span className="mr-auto text-sm text-teal-700 dark:text-teal-400" role="status">Đã lưu ✓</span>
                )}
              </div>
            )}
          </form>

          {/* setLessonCount la ham setter cua React: khong doi giua cac lan render -> effect trong LessonManager khong chay thua */}
          <LessonManager courseId={courseId} onLessonsChange={setLessonCount} />
        </div>

        <aside className="space-y-6 lg:sticky lg:top-4">
          <section className={cardClass}>
            <div className="mb-3 flex items-center justify-between gap-3">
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
              <div className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200" role="alert">
                <p className="font-semibold">
                  {course.status === 'ARCHIVED' ? 'Khóa học đã bị admin gỡ' : 'Khóa học chưa được duyệt'}
                </p>
                <p className="mt-1 whitespace-pre-line wrap-anywhere">{course.rejectionReason}</p>
              </div>
            )}
            <ErrorAlert error={statusError} fallback="Không đổi được trạng thái" />
            <div className="flex flex-col gap-2">
              {statusActions?.map((action) => (
                <button
                  key={action.to}
                  type="button"
                  className={action.to === 'PUBLISHED' || action.to === 'PENDING_REVIEW' ? primaryButtonClass : `py-2! ${secondaryButtonClass}`}
                  // Gui duyet can >= 1 bai (backend cung tra 409) -> tat nut som, kem goi y trong danh sach kiem tra
                  disabled={changingStatus || (action.to === 'PENDING_REVIEW' && lessonCount === 0)}
                  onClick={() => handleStatus(action.to)}
                >
                  {action.label}
                </button>
              ))}
            </div>
          </section>

          <ChecklistCard course={course} lessonCount={lessonCount} />
        </aside>
      </div>
    </InstructorCourseNav>
  )
}

// Danh sach kiem tra truoc khi gui duyet: tinh tren du lieu DA LUU (cai admin se thay), khong tren form dang go.
// Chi "co bai giang" la bat buoc (backend chan); cac muc con lai la goi y cho trang khoa hoc day du
function ChecklistCard({ course, lessonCount }) {
  const items = [
    { done: lessonCount > 0, label: 'Có ít nhất 1 bài giảng', required: true },
    { done: Boolean(course.subtitle), label: 'Mô tả ngắn' },
    { done: (course.description ?? '').length >= 100, label: 'Mô tả chi tiết (từ 100 ký tự)' },
    { done: Boolean(course.thumbnailUrl), label: 'Ảnh bìa' },
    { done: (course.learningOutcomes ?? []).length >= 3, label: 'Từ 3 mục "Học viên sẽ học được gì"' },
    { done: (course.requirements ?? []).length > 0, label: 'Yêu cầu trước khi học' },
  ]
  const doneCount = items.filter((item) => item.done).length
  return (
    <section className={cardClass}>
      <h2 className="mb-1 text-lg font-semibold">Mức độ hoàn thiện</h2>
      <p className={`mb-3 text-sm ${mutedTextClass}`}>{doneCount}/{items.length} mục · tính theo nội dung đã lưu</p>
      <div className="mb-4 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700" role="progressbar"
        aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={doneCount} aria-label="Mức độ hoàn thiện">
        <div className="h-full rounded-full bg-teal-600" style={{ width: `${(doneCount / items.length) * 100}%` }} />
      </div>
      <ul className="space-y-2 text-sm">
        {items.map((item) => (
          <li key={item.label} className="flex items-start gap-2">
            {item.done
              ? <Icon name="success" className="mt-0.5 text-teal-600 dark:text-teal-400" />
              : <span className="mt-1 size-3.5 shrink-0 rounded-full border-2 border-slate-400" aria-hidden="true" />}
            <span className={item.done ? mutedTextClass : ''}>
              <span className="sr-only">{item.done ? 'Đã xong: ' : 'Chưa xong: '}</span>
              {item.label}
              {item.required && !item.done && <span className="ml-1 text-xs font-semibold text-red-700 dark:text-red-300">(bắt buộc)</span>}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

// "12/100" duoi o nhap: giang vien biet con bao nhieu ky tu truoc khi bi cat
function CharCount({ value, max }) {
  return <span className={`mt-1 block text-right text-xs font-normal ${mutedTextClass}`}>{value.length}/{max}</span>
}

export default InstructorCourseEditPage
