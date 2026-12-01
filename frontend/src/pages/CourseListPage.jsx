import { useEffect, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import client from '../api/client'
import CourseCard from '../components/CourseCard'
import { rememberCourseListUrl } from '../utils/courseListUrl'
import { isNotFoundError } from '../utils/errors'
import { courseUrl } from '../utils/slug'
import ErrorAlert from '../components/ErrorAlert'
import Pagination from '../components/Pagination'
import NotFoundPage from './NotFoundPage'
import { cardClass, inputClass, mutedTextClass, primaryButtonClass } from '../styles'
import StarRating from '../components/StarRating'
import { formatPrice, formatTotalDuration } from '../utils/format'

// "12 bai · 3 giờ 20 phút" (an phan thoi luong neu chua co video)
function CourseMeta({ stats }) {
  if (!stats) {
    return null
  }
  if (stats.lessonCount === 0) {
    return (
      <p className={`text-sm ${mutedTextClass}`}>
        Sắp ra mắt
      </p>
    )
  }
  const duration = formatTotalDuration(stats.totalDurationSeconds)
  return (
    <>
      {/* Giong Udemy: 4,7 ★★★★★ (128). Chua co danh gia -> an dong nay, khong hien "0 sao" */}
      {stats.reviewCount > 0 && (
        <p className="flex items-center gap-1 text-sm">
          <strong className="text-amber-700 dark:text-amber-400">{stats.averageRating.toLocaleString('vi-VN')}</strong>
          <StarRating value={stats.averageRating} size="text-sm" />
          <span className={mutedTextClass}>({stats.reviewCount})</span>
        </p>
      )}
      <p className={`text-sm ${mutedTextClass}`}>
        {stats.lessonCount} bài{duration && ` · ${duration}`}
      </p>
    </>
  )
}

function CourseListPage() {
  // Tu khoa, linh vuc va so trang nam tren URL: /?q=java&category=IT&page=1
  // -> F5 khong mat, bam Back quay lai dung trang, gui link cho nguoi khac duoc
  const [searchParams, setSearchParams] = useSearchParams()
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
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-1 text-3xl font-bold">Khóa học</h1>
      <p className={`mb-6 ${mutedTextClass}`}>Chọn một khóa học để bắt đầu.</p>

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
        // Dien thoai: hang nut cuon ngang trong khung, trang khong bi cuon ngang
        <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
          {[{ code: '', label: 'Tất cả' }, ...categories].map((item) => (
            <button
              key={item.code || 'all'}
              type="button"
              // aria-pressed: trinh doc man hinh biet nut nao dang duoc chon
              aria-pressed={item.code === category}
              onClick={() => handleCategoryChange(item.code)}
              className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-sm transition ${item.code === category
                ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-600'
                : 'border-slate-300 hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-700'
                }`}
            >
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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map((course) => (
          <CourseCard
            key={course.id}
            to={courseUrl(course.id, course.title)}
            title={course.title}
            thumbnailUrl={course.thumbnailUrl}
            instructorName={course.instructorName}
            label={course.categoryLabel}
          >
            <CourseMeta stats={course.stats} />
            <p className="mt-2 font-bold text-teal-700 dark:text-teal-400">{formatPrice(course.price)}</p>
          </CourseCard>
        ))}
      </div>

      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={handlePageChange} />}
    </main>
  )
}

export default CourseListPage
