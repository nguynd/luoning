import { useEffect, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import client from '../api/client'
import CourseSummaryCard from '../components/CourseSummaryCard'
import Icon from '../components/Icon'
import { categoryIcon } from '../utils/categories'
import { useMyEnrollments } from '../hooks/useMyEnrollments'
import { rememberCourseListUrl } from '../utils/courseListUrl'
import { isNotFoundError } from '../utils/errors'
import ErrorAlert from '../components/ErrorAlert'
import Pagination from '../components/Pagination'
import NotFoundPage from './NotFoundPage'
import { cardClass, inputClass, mutedTextClass, primaryButtonClass } from '../styles'

function CourseListPage() {
  // Tu khoa, linh vuc va so trang nam tren URL: /?q=java&category=IT&page=1
  // -> F5 khong mat, bam Back quay lai dung trang, gui link cho nguoi khac duoc
  const [searchParams, setSearchParams] = useSearchParams()
  // Khoa hoc vien da dang ky: VAN hien trong ket qua tim kiem, nhung danh dau "Da dang ky"
  const { enrollments } = useMyEnrollments()
  const enrolledIds = new Set(enrollments.map((item) => item.courseId))
  const location = useLocation()
  const q = searchParams.get('q') ?? ''
  const category = searchParams.get('category') ?? ''
  const page = Math.max(Number(searchParams.get('page')) || 0, 0)

  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [categories, setCategories] = useState([])

  // Danh sach linh vuc lay tu backend (1 nguon duy nhat). Loi thi chi an hang nut loc, trang van dung duoc
  useEffect(() => {
    client.get('/courses/categories')
      .then((response) => setCategories(response.data))
      .catch(() => setCategories([]))
  }, [])

  // Nho URL danh sach hien tai (vd "/?q=java&page=1") -> trang chi tiet dung cho nut "Tat ca khoa hoc"
  useEffect(() => {
    rememberCourseListUrl(location.pathname + location.search)
  }, [location.pathname, location.search])

  // Goi lai API moi khi tu khoa hoac trang doi
  useEffect(() => {
    let ignore = false
    // category rong -> undefined -> axios khong gui tham so nay -> moi linh vuc
    client.get('/courses', { params: { q, page, category: category || undefined } })
      .then((response) => {
        if (ignore) {
          return
        }
        const { totalPages } = response.data
        // Trang tren URL vuot qua so trang that (vd ?page=3 nhung chi co 2 trang)
        // -> chuyen ve trang cuoi; replace de nut Back khong quay lai trang loi
        if (totalPages > 0 && page >= totalPages) {
          setSearchParams((prev) => {
            prev.set('page', String(totalPages - 1))
            return prev
          }, { replace: true })
          return
        }
        setData(response.data)
        setError(null)
      })
      .catch((err) => {
        if (!ignore) {
          setError(err)
        }
      })
    // Neu q/page doi truoc khi request cu tra ve -> bo qua ket qua cu
    return () => {
      ignore = true
    }
  }, [q, category, page, setSearchParams])

  // Doi 1 vai tham so, giu nguyen cac tham so con lai. Gia tri rong/null -> xoa khoi URL cho gon
  function updateParams(changes) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      for (const [key, value] of Object.entries(changes)) {
        if (value) {
          next.set(key, value)
        } else {
          next.delete(key)
        }
      }
      return next
    })
  }

  function handleSearch(event) {
    event.preventDefault()
    const keyword = new FormData(event.currentTarget).get('q').trim()
    // Tim tu khoa moi -> ve trang dau, van giu linh vuc dang chon
    updateParams({ q: keyword, page: null })
  }

  function handleCategoryChange(code) {
    // Doi linh vuc -> ve trang dau (trang 3 cua "Tat ca" co the khong ton tai trong "Am nhac")
    updateParams({ category: code, page: null })
  }

  function handlePageChange(newPage) {
    // Trang 0 khong can ghi len URL
    updateParams({ page: newPage > 0 ? String(newPage) : null })
    window.scrollTo(0, 0)
  }

  const categoryLabel = categories.find((item) => item.code === category)?.label

  // URL khong hop le -> trang 404:
  // - ?page=abc, ?page=-1 (khong phai so nguyen >= 0)
  // - ?category=XYZ khong co trong danh sach (chi kiem tra khi da tai xong danh sach)
  // - backend tra 400/404 (luoi an toan, vd danh sach linh vuc tai loi)
  const rawPage = searchParams.get('page')
  const invalidPage = rawPage !== null && !/^\d+$/.test(rawPage)
  const invalidCategory = category !== '' && categories.length > 0 && !categoryLabel
  if (invalidPage || invalidCategory || isNotFoundError(error)) {
    return <NotFoundPage />
  }

  const courses = data?.content ?? []

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-1 text-3xl font-bold">Tất cả khóa học</h1>
      <p className={`mb-6 ${mutedTextClass}`}>Tìm khóa học theo tên hoặc lọc theo lĩnh vực.</p>

      {/* key={q}: khi q tren URL doi (vd bam Back), o nhap duoc tao lai voi gia tri moi */}
      <form className="mb-6 flex gap-2" onSubmit={handleSearch}>
        <input
          key={q}
          className={`${inputClass} mt-0!`}
          name="q"
          defaultValue={q}
          placeholder="Tìm theo tên khóa học..."
        />
        <button className={`${primaryButtonClass} whitespace-nowrap`} type="submit">Tìm</button>
      </form>

      {categories.length > 0 && (
        // Xuong dong (flex-wrap) thay vi cuon ngang: 10 linh vuc vua 2 dong, khong con thanh cuon xam cua Windows
        <div className="mb-6 flex flex-wrap gap-2">
          {[{ code: '', label: 'Tất cả' }, ...categories].map((item) => (
            <button
              key={item.code || 'all'}
              type="button"
              // aria-pressed: trinh doc man hinh biet nut nao dang duoc chon
              aria-pressed={item.code === category}
              onClick={() => handleCategoryChange(item.code)}
              className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-1.5 text-sm transition ${item.code === category
                ? 'border-brand-700 bg-brand-700 text-white dark:border-brand-500 dark:bg-brand-600'
                : 'border-slate-300 bg-white hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700'
                }`}
            >
              {item.code && <Icon name={categoryIcon(item.code)} className="text-xs" />}
              {item.label}
            </button>
          ))}
        </div>
      )}

      <ErrorAlert error={error} fallback="Không tải được danh sách khóa học" />

      {!data && !error && <p className={`${cardClass} ${mutedTextClass}`}>Đang tải khóa học...</p>}

      {data && courses.length === 0 && (
        <p className={`${cardClass} ${mutedTextClass}`}>
          {q ? `Không tìm thấy khóa học nào với từ khóa "${q}"` : 'Chưa có khóa học nào'}
          {categoryLabel && ` trong lĩnh vực ${categoryLabel}`}.
        </p>
      )}

      {data && q && courses.length > 0 && (
        <p className={`mb-4 ${mutedTextClass}`}>Tìm thấy {data.totalElements} khóa học cho "{q}"</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {courses.map((course) => (
          <CourseSummaryCard key={course.id} course={course} enrolled={enrolledIds.has(course.id)} />
        ))}
      </div>

      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={handlePageChange} />}
    </main>
  )
}

export default CourseListPage
