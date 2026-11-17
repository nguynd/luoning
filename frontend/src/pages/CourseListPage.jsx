import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import client from '../api/client'
import CourseCard from '../components/CourseCard'
import ErrorAlert from '../components/ErrorAlert'
import Pagination from '../components/Pagination'
import { cardClass, inputClass, mutedTextClass, primaryButtonClass } from '../styles'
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
    <p className={`text-sm ${mutedTextClass}`}>
      {stats.lessonCount} bài{duration && ` · ${duration}`}
    </p>
  )
}

function CourseListPage() {
  // Tu khoa va so trang nam tren URL: /?q=java&page=1
  // -> F5 khong mat, bam Back quay lai dung trang, gui link cho nguoi khac duoc
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const page = Math.max(Number(searchParams.get('page')) || 0, 0)

  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  // Goi lai API moi khi tu khoa hoac trang doi
  useEffect(() => {
    let ignore = false
    client.get('/courses', { params: { q, page } })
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
  }, [q, page, setSearchParams])

  function handleSearch(event) {
    event.preventDefault()
    const keyword = new FormData(event.currentTarget).get('q').trim()
    // Tim tu khoa moi -> ve trang dau
    setSearchParams(keyword ? { q: keyword } : {})
  }

  function handlePageChange(newPage) {
    const params = { page: String(newPage) }
    if (q) {
      params.q = q
    }
    setSearchParams(params)
    window.scrollTo(0, 0)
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

      <ErrorAlert error={error} fallback="Không tải được danh sách khóa học" />

      {!data && !error && <p className={`${cardClass} ${mutedTextClass}`}>Đang tải khóa học...</p>}

      {data && courses.length === 0 && (
        <p className={`${cardClass} ${mutedTextClass}`}>
          {q ? `Không tìm thấy khóa học nào với từ khóa "${q}".` : 'Chưa có khóa học nào.'}
        </p>
      )}

      {data && q && courses.length > 0 && (
        <p className={`mb-4 ${mutedTextClass}`}>Tìm thấy {data.totalElements} khóa học cho "{q}"</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map((course) => (
          <CourseCard
            key={course.id}
            to={`/courses/${course.id}`}
            title={course.title}
            thumbnailUrl={course.thumbnailUrl}
            instructorName={course.instructorName}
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
