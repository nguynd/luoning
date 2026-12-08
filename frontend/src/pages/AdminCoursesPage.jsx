import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import client from '../api/client'
import Avatar from '../components/Avatar'
import CourseThumbnail from '../components/CourseThumbnail'
import ErrorAlert from '../components/ErrorAlert'
import Icon from '../components/Icon'
import Pagination from '../components/Pagination'
import { useToast } from '../context/DialogContext'
import { cardClass, dangerButtonClass, inputClass, mutedTextClass, secondaryButtonClass } from '../styles'
import { STATUS_LABELS, statusBadgeClass } from '../utils/courseStatus'
import { formatPrice } from '../utils/format'
import { courseUrl } from '../utils/slug'

const STATUS_FILTERS = [
  { value: '', label: 'Tất cả' },
  { value: 'PUBLISHED', label: 'Đã xuất bản' },
  { value: 'PENDING_REVIEW', label: 'Chờ duyệt' },
  { value: 'DRAFT', label: 'Nháp' },
  { value: 'ARCHIVED', label: 'Đã gỡ' },
]
const PAGE_SIZE = 20

// Hop nhap ly do go khoa. Ly do bat buoc: giang vien nhan qua thong bao va thay o trang sua khoa
function TakedownDialog({ course, onClose, onDone }) {
  const dialogRef = useRef(null)
  const [reason, setReason] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    dialogRef.current.showModal()
    dialogRef.current.querySelector('textarea')?.focus()
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const response = await client.put(`/admin/courses/${course.id}/takedown`, { reason: reason.trim() })
      onDone(response.data)
    } catch (err) {
      setError(err)
      setSubmitting(false)
    }
  }

  return (
    <dialog ref={dialogRef} aria-labelledby="takedown-title" onCancel={(event) => { event.preventDefault(); onClose() }}
      className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-950/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
      <form className="p-6" onSubmit={handleSubmit}>
        <h2 id="takedown-title" className="text-lg font-semibold">Gỡ khóa học vi phạm</h2>
        <p className={`mt-1 text-sm ${mutedTextClass}`}>
          "{course.title}" sẽ bị ẩn khỏi trang công khai, không ai đăng ký mới được. Học viên đã đăng ký vẫn học tiếp.
          Giảng viên phải sửa và gửi duyệt lại.
        </p>
        <label className="mt-4 block text-sm font-medium">
          Lý do gỡ (gửi cho giảng viên)
          <textarea className={`${inputClass} min-h-24`} required maxLength={1000} value={reason}
            placeholder="Ví dụ: Mô tả chứa nội dung quảng cáo" onChange={(event) => setReason(event.target.value)} />
        </label>
        <ErrorAlert error={error} fallback="Không gỡ được khóa học" />
        <div className="mt-5 flex justify-end gap-3">
          <button className={secondaryButtonClass} type="button" onClick={onClose}>Hủy</button>
          <button className={`${dangerButtonClass} border-red-600! bg-red-600! text-white! hover:bg-red-700!`} type="submit"
            disabled={submitting || !reason.trim()}>
            {submitting ? 'Đang gỡ...' : 'Gỡ khóa học'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

// Admin quan ly MOI khoa hoc: loc trang thai, tim theo ten khoa / giang vien, go khoa vi pham
function AdminCoursesPage() {
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  // Bo loc nam tren URL giong trang Nguoi dung: F5 / Back / link tu dashboard deu giu nguyen
  const status = STATUS_FILTERS.some((item) => item.value === searchParams.get('status')) ? searchParams.get('status') : ''
  const query = searchParams.get('q') ?? ''
  const page = Math.max(Number(searchParams.get('page')) || 0, 0)
  const key = `${status}-${query}-${page}`

  const [courses, setCourses] = useState(null) // { key, data }
  const [loadError, setLoadError] = useState(null)
  const [draft, setDraft] = useState(query)
  const [takingDown, setTakingDown] = useState(null) // khoa dang mo hop go

  useEffect(() => {
    const params = { page, size: PAGE_SIZE }
    if (status) {
      params.status = status
    }
    if (query) {
      params.q = query
    }
    // Bo loc doi khi request cu chua ve (go "ngu" roi "nguyen"): response cu ve SAU se ghi de ket qua moi.
    // ignore: effect cu bi don (cleanup) -> ket qua cua no bi bo qua (cau 169, 203)
    let ignore = false
    client.get('/admin/courses', { params })
      .then((response) => {
        if (ignore) {
          return
        }
        setCourses({ key: `${status}-${query}-${page}`, data: response.data })
        setLoadError(null)
      })
      .catch((err) => !ignore && setLoadError(err))
    return () => {
      ignore = true
    }
  }, [status, query, page])

  function updateParams(next) {
    const params = { status, q: query, page: String(page), ...next }
    setSearchParams(Object.fromEntries(Object.entries(params).filter(([, value]) => value && value !== '0')), { replace: true })
  }

  // Debounce 300ms: go xong moi tim
  useEffect(() => {
    const trimmed = draft.trim()
    if (trimmed === query) {
      return
    }
    const timer = setTimeout(() => updateParams({ q: trimmed, page: '0' }), 300)
    return () => clearTimeout(timer)
  })

  function handleTakenDown(updated) {
    // Thay dung dong do (status + ly do moi), khong tai lai ca trang
    setCourses((prev) => ({
      ...prev,
      data: { ...prev.data, content: prev.data.content.map((item) => (item.id === updated.id ? { ...item, ...updated, stats: item.stats } : item)) },
    }))
    setTakingDown(null)
    toast(`Đã gỡ "${updated.title}" và gửi thông báo cho giảng viên`)
  }

  const data = courses?.data
  const stale = courses?.key !== key

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Khóa học</h1>
        <p className={mutedTextClass}>Mọi khóa học trên hệ thống: tìm theo tên khóa hoặc giảng viên, gỡ khóa vi phạm.</p>
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Lọc theo trạng thái">
          {STATUS_FILTERS.map((item) => (
            <button key={item.value} role="tab" aria-selected={status === item.value} type="button"
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-medium ${status === item.value
                ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                : 'border-slate-200 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-700'}`}
              onClick={() => updateParams({ status: item.value, page: '0' })}>
              {item.label}
            </button>
          ))}
        </div>
        <label className="relative block w-full sm:w-80">
          <span className="sr-only">Tìm theo tên khóa hoặc giảng viên</span>
          <Icon name="search" className={`pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 ${mutedTextClass}`} />
          <input className={`${inputClass} mt-0! pl-9`} type="search" placeholder="Tên khóa, tên hoặc email giảng viên..."
            value={draft} onChange={(event) => setDraft(event.target.value)} />
        </label>
      </div>

      <ErrorAlert error={loadError} fallback="Không tải được danh sách khóa học" />

      {!data && !loadError && <p className={`${cardClass} ${mutedTextClass}`}>Đang tải...</p>}
      {data && (
        <section className={`${cardClass} p-0! overflow-hidden ${stale ? 'opacity-60' : ''}`}>
          <p className={`border-b border-slate-200 px-6 py-3 text-sm dark:border-slate-700 ${mutedTextClass}`}>
            {data.totalElements} khóa học{query && <> khớp “{query}”</>}
          </p>
          {data.content.length === 0 && <p className={`px-6 py-10 text-center ${mutedTextClass}`}>Không có khóa học nào.</p>}
          {data.content.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className={`bg-slate-50 text-xs tracking-wide uppercase dark:bg-slate-900/40 ${mutedTextClass}`}>
                  <tr>
                    <th className="px-6 py-3 font-medium">Khóa học</th>
                    <th className="px-3 py-3 font-medium">Giảng viên</th>
                    <th className="px-3 py-3 font-medium">Trạng thái</th>
                    <th className="px-3 py-3 text-right font-medium">Học viên</th>
                    <th className="px-3 py-3 text-right font-medium">Đánh giá</th>
                    <th className="px-6 py-3 text-right font-medium"><span className="sr-only">Thao tác</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {data.content.map((course) => (
                    <tr key={course.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/30">
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-3">
                          <CourseThumbnail url={course.thumbnailUrl} title={course.title} category={course.category}
                            className="w-20! shrink-0 rounded text-[10px]" />
                          <div className="min-w-0">
                            <Link className="line-clamp-2 font-medium hover:underline" to={courseUrl(course.id, course.title)}>{course.title}</Link>
                            <span className={`text-xs ${mutedTextClass}`}>{course.categoryLabel} · {course.price > 0 ? formatPrice(course.price) : 'Miễn phí'}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <Avatar name={course.instructorName} src={course.instructorAvatarUrl} className="size-7 text-[10px]" />
                          <span className="whitespace-nowrap">{course.instructorName}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span className={statusBadgeClass(course.status)}>{STATUS_LABELS[course.status]}</span>
                        {/* Khoa bi go / bi tu choi: hien ly do de admin khac biet vi sao */}
                        {course.rejectionReason && (
                          <span className={`mt-1 block max-w-48 truncate text-xs ${mutedTextClass}`} title={course.rejectionReason}>
                            {course.rejectionReason}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">{course.stats?.studentCount ?? 0}</td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {course.stats?.reviewCount > 0
                          ? <>{course.stats.averageRating.toLocaleString('vi-VN')} <Icon name="star" className="text-amber-500" /> <span className={mutedTextClass}>({course.stats.reviewCount})</span></>
                          : <span className={mutedTextClass}>—</span>}
                      </td>
                      <td className="px-6 py-3">
                        <div className="flex justify-end gap-2">
                          {course.status === 'PENDING_REVIEW' && (
                            <Link className={`${secondaryButtonClass} px-3! py-1.5! text-sm`} to="/admin/reviews">Duyệt</Link>
                          )}
                          {course.status === 'PUBLISHED' && (
                            <button className={`${dangerButtonClass} px-3! py-1.5! text-sm`} type="button" onClick={() => setTakingDown(course)}>
                              Gỡ
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={(next) => { updateParams({ page: String(next) }); window.scrollTo(0, 0) }} />}

      {takingDown && (
        <TakedownDialog key={takingDown.id} course={takingDown} onClose={() => setTakingDown(null)} onDone={handleTakenDown} />
      )}
    </main>
  )
}

export default AdminCoursesPage
