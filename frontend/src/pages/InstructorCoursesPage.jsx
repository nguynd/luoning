import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import client from '../api/client'
import CourseCard from '../components/CourseCard'
import ErrorAlert from '../components/ErrorAlert'
import Icon from '../components/Icon'
import StarRating from '../components/StarRating'
import useCategories from '../hooks/useCategories'
import { cardClass, inputClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import { STATUS_LABELS, statusColorClass } from '../utils/courseStatus'
import { formatPrice } from '../utils/format'

// Bo loc trang thai (giong tab o trang danh sach khoa hoc cua hoc vien). Gia tri luu tren URL ?status=
const FILTERS = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'DRAFT', label: STATUS_LABELS.DRAFT },
  { value: 'PENDING_REVIEW', label: STATUS_LABELS.PENDING_REVIEW },
  { value: 'PUBLISHED', label: STATUS_LABELS.PUBLISHED },
  { value: 'ARCHIVED', label: STATUS_LABELS.ARCHIVED },
]

// Khoa hoc cua giang vien (/instructor/courses). Dung chung the khoa hoc (CourseCard) voi trang hoc vien:
// anh bia + nhan trang thai tren anh + so bai / hoc vien / danh gia. Bam the -> trang quan ly khoa
function InstructorCoursesPage() {
  const [courses, setCourses] = useState(null)
  const [error, setError] = useState(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const status = FILTERS.some((f) => f.value === searchParams.get('status')) ? searchParams.get('status') : 'ALL'
  const dialogRef = useRef(null)

  useEffect(() => {
    client.get('/instructor/courses')
      .then((response) => setCourses(response.data))
      .catch((err) => setError(err))
  }, [])

  // showModal() tu dua focus vao phan tu bam duoc DAU TIEN (nut X) -> chuyen ngay vao o ten khoa cho go luon
  function openCreate() {
    dialogRef.current?.showModal()
    document.getElementById('create-course-name')?.focus()
  }

  function selectFilter(value) {
    setSearchParams(value === 'ALL' ? {} : { status: value }, { replace: true })
  }

  const counts = Object.fromEntries(FILTERS.map((f) => [
    f.value, courses?.filter((c) => f.value === 'ALL' || c.status === f.value).length ?? 0,
  ]))
  const visible = courses?.filter((c) => status === 'ALL' || c.status === status) ?? []

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Khóa học của tôi</h1>
          <p className={mutedTextClass}>Chọn một khóa để sửa nội dung, bài giảng, đề thi và xem học viên.</p>
        </div>
        <button className={primaryButtonClass} type="button" onClick={openCreate}>
          <Icon name="plus" className="mr-1.5" />Tạo khóa học
        </button>
      </div>

      <ErrorAlert error={error} fallback="Không tải được khóa học của bạn" />
      {!courses && !error && <p className={`${cardClass} ${mutedTextClass}`}>Đang tải...</p>}

      {courses?.length === 0 && (
        <div className={`${cardClass} text-center`}>
          <p className={`mb-4 ${mutedTextClass}`}>Bạn chưa có khóa học nào. Bắt đầu bằng tên khóa, phần còn lại nhập sau.</p>
          <button className={primaryButtonClass} type="button" onClick={openCreate}>Tạo khóa học đầu tiên</button>
        </div>
      )}

      {courses?.length > 0 && (
        <>
          {/* Tab loc: an tab 0 khoa (tru "Tat ca") cho gon */}
          <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Lọc theo trạng thái">
            {FILTERS.filter((f) => f.value === 'ALL' || counts[f.value] > 0 || f.value === status).map((f) => (
              <button key={f.value} role="tab" aria-selected={status === f.value} type="button"
                className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-medium ${status === f.value
                  ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                  : 'border-slate-200 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-700'}`}
                onClick={() => selectFilter(f.value)}>
                {f.label} <span className="opacity-70">({counts[f.value]})</span>
              </button>
            ))}
          </div>

          {visible.length === 0 && <p className={`${cardClass} ${mutedTextClass}`}>Không có khóa nào ở trạng thái này.</p>}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((course) => (
              <CourseCard
                key={course.id}
                to={`/instructor/courses/${course.id}`}
                title={course.title}
                thumbnailUrl={course.thumbnailUrl}
                category={course.category}
                label={course.categoryLabel}
                badge={STATUS_LABELS[course.status]}
                badgeClass={statusColorClass(course.status)}
              >
                <InstructorCourseMeta course={course} />
              </CourseCard>
            ))}
          </div>
        </>
      )}

      <CreateCourseDialog dialogRef={dialogRef} />
    </main>
  )
}

// Dong so lieu duoi the: so bai, hoc vien, danh gia, gia
function InstructorCourseMeta({ course }) {
  const stats = course.stats
  return (
    <>
      {stats?.reviewCount > 0 && (
        <p className="flex items-center gap-1 text-sm">
          <strong className="text-amber-700 dark:text-amber-400">{stats.averageRating.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}</strong>
          <StarRating value={stats.averageRating} size="text-sm" />
          <span className={mutedTextClass}>({stats.reviewCount})</span>
        </p>
      )}
      <p className={`flex flex-wrap items-center gap-x-3 text-sm ${mutedTextClass}`}>
        <span><Icon name="book" className="mr-1" />{stats?.lessonCount ?? 0} bài</span>
        <span><Icon name="users" className="mr-1" />{stats?.studentCount ?? 0} học viên</span>
      </p>
      <p className="mt-2 font-bold text-brand-700 dark:text-brand-400">{formatPrice(course.price)}</p>
    </>
  )
}

// Tao nhanh chi can ten, linh vuc, gia -> sang trang sua de nhap tiep (giong Udemy).
// <dialog> + showModal(): trinh duyet tu lo khoa focus trong hop, phim Esc dong, nen mo phia sau
const emptyForm = { title: '', category: 'OTHER', price: 0 }

function CreateCourseDialog({ dialogRef }) {
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const categories = useCategories()
  const navigate = useNavigate()

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  function close() {
    dialogRef.current?.close()
  }

  async function handleCreate(event) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const response = await client.post('/courses', { ...form, price: Number(form.price) })
      close()
      navigate(`/instructor/courses/${response.data.id}`)
    } catch (err) {
      setError(err)
      setSubmitting(false) // chi tat khi loi: thanh cong thi trang nay da bi go
    }
  }

  return (
    <dialog ref={dialogRef} aria-labelledby="create-course-title"
      className="m-auto w-full max-w-md rounded-lg border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-900/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
      onClose={() => { setForm(emptyForm); setError(null) }}>
      <form className="p-6" onSubmit={handleCreate}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 id="create-course-title" className="text-xl font-semibold">Tạo khóa học mới</h2>
          <button aria-label="Đóng" className="cursor-pointer rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-700" type="button" onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        <p className={`mb-4 text-sm ${mutedTextClass}`}>Mô tả, ảnh bìa và bài giảng sẽ nhập ở bước sau.</p>

        <ErrorAlert error={error} fallback="Không tạo được khóa học" />

        <label className="mb-4 block text-sm font-semibold">
          Tên khóa học
          <input id="create-course-name" className={inputClass} name="title" value={form.title} onChange={handleChange} maxLength={100} required />
        </label>
        <label className="mb-4 block text-sm font-semibold">
          Lĩnh vực
          <select className={inputClass} name="category" value={form.category} onChange={handleChange}>
            {categories.map((item) => (
              <option key={item.code} value={item.code}>{item.label}</option>
            ))}
          </select>
        </label>
        <label className="mb-5 block text-sm font-semibold">
          Giá (VNĐ, nhập 0 nếu miễn phí)
          <input className={inputClass} type="number" name="price" min={0} step={1000} value={form.price} onChange={handleChange} required />
        </label>

        <div className="flex justify-end gap-2">
          <button className={secondaryButtonClass} type="button" onClick={close}>Hủy</button>
          <button className={primaryButtonClass} type="submit" disabled={submitting}>
            {submitting ? 'Đang tạo...' : 'Tạo và tiếp tục'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export default InstructorCoursesPage
