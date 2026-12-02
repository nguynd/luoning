import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import client from '../api/client'
import CourseCard from '../components/CourseCard'
import CourseCarousel from '../components/CourseCarousel'
import CourseSummaryCard from '../components/CourseSummaryCard'
import EelMascot from '../components/EelMascot'
import Icon from '../components/Icon'
import ProgressBar from '../components/ProgressBar'
import { useAuth } from '../context/AuthContext'
import { useMyEnrollments } from '../hooks/useMyEnrollments'
import { mutedTextClass, primaryButtonClass } from '../styles'
import { learnAction } from '../utils/progress'
import { courseUrl } from '../utils/slug'

// Cac hang khoa tieu bieu (API H1). Hang rong -> an
const ROWS = [
  { type: 'top-rated', title: 'Được đánh giá cao nhất' },
  { type: 'popular', title: 'Phổ biến nhất' }, // nhieu hoc vien dang ky nhat
  { type: 'newest', title: 'Mới ra mắt' },
]

// Phan dau trang: cau chao + o tim kiem (chuyen sang /courses?q=...) + linh vat
function Hero() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')

  function handleSearch(event) {
    event.preventDefault()
    const keyword = q.trim()
    navigate(keyword ? `/courses?q=${encodeURIComponent(keyword)}` : '/courses')
  }

  return (
    <section className="mb-12 flex items-center gap-8 rounded-2xl bg-gradient-to-br from-brand-50 to-white px-6 py-10 sm:px-10 dark:from-brand-950 dark:to-slate-900">
      <div className="min-w-0 flex-1">
        <h1 className="text-3xl leading-tight font-extrabold sm:text-4xl">
          Học lập trình theo cách của bạn
        </h1>
        <p className={`mt-3 max-w-xl text-lg ${mutedTextClass}`}>
          Video bài giảng, lớp học trực tuyến cùng giảng viên và bài kiểm tra giúp bạn tiến bộ từng ngày.
        </p>
        <form className="mt-6 flex max-w-xl gap-2" onSubmit={handleSearch} role="search">
          <label className="relative flex-1">
            <span className="sr-only">Tìm khóa học</span>
            <Icon name="search" className={`absolute top-1/2 left-3 -translate-y-1/2 ${mutedTextClass}`} />
            <input
              className="w-full rounded-lg border border-slate-200 bg-white py-3 pr-3 pl-10 focus:border-brand-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Bạn muốn học gì hôm nay?"
            />
          </label>
          <button className={primaryButtonClass} type="submit">Tìm khóa học</button>
        </form>
      </div>
      {/* Linh vat lon: an tren man hinh hep cho khoi chat */}
      <EelMascot className="hidden h-56 w-auto shrink-0 md:block" />
    </section>
  )
}

// Thu tu trong hang: dang hoc do -> chua bat dau -> da xong (hoc vien hoc xong het van thay khoa cua minh)
function learningOrder(item) {
  if (item.courseCompleted) {
    return 2
  }
  return item.progressPercent > 0 || item.completedLessons > 0 ? 0 : 1
}

// "Khoa hoc cua ban" (chi hoc vien da dang nhap): moi khoa da dang ky CO BAI GIANG.
// Bam vao -> hoc tiep dung bai dang hoc / bat dau bai 1 / xem lai khoa da xong.
// enrollments do HomePage tai 1 lan, dung chung de loc cac hang kham pha
function ContinueLearning({ enrollments }) {
  // Khoa chua co bai giang thi chua co gi de hoc -> bo qua. sort on dinh: cung nhom giu thu tu dang ky moi nhat
  const items = enrollments
    .filter((item) => item.totalLessons > 0)
    .sort((a, b) => learningOrder(a) - learningOrder(b))
  if (items.length === 0) {
    return null
  }
  return (
    <CourseCarousel title="Khóa học của bạn" viewAllTo="/my-courses">
      {items.map((item) => {
        const basePath = courseUrl(item.courseId, item.courseTitle)
        const action = learnAction(basePath, { ...item, percent: item.progressPercent }, null)
        return (
          <CourseCard
            key={item.id}
            to={action.to ?? basePath}
            title={item.courseTitle}
            thumbnailUrl={item.thumbnailUrl}
            instructorName={item.instructorName}
          >
            <ProgressBar percent={item.progressPercent} />
            <p className={`mt-1.5 text-sm ${mutedTextClass}`}>
              {item.progressPercent}% · {item.completedLessons}/{item.totalLessons} bài
            </p>
            <p className="mt-1 text-sm font-semibold text-brand-700 dark:text-brand-400">
              <Icon name={item.courseCompleted ? 'success' : 'play-circle'} /> {action.label}
            </p>
          </CourseCard>
        )
      })}
    </CourseCarousel>
  )
}

const ROW_SIZE = 12 // so the toi da moi hang
const FETCH_SIZE = 20 // xin du: loc bo khoa da dang ky xong van con du the

// Trang chu (H2): mat tien kieu Udemy - hang khoa tieu bieu truot ngang. Danh sach day du o /courses
function HomePage() {
  const { user } = useAuth()
  const isStudent = user?.role === 'STUDENT'
  const [rows, setRows] = useState(null) // { 'top-rated': [...], popular: [...], newest: [...] }
  const { enrollments, ready: enrollmentsReady } = useMyEnrollments()

  useEffect(() => {
    // 3 hang tai SONG SONG; 1 hang loi thi chi hang do rong, cac hang khac van hien
    Promise.all(ROWS.map((row) => client.get('/courses/featured', { params: { type: row.type, limit: FETCH_SIZE } })
      .then((response) => response.data)
      .catch(() => [])))
      .then((results) => setRows(Object.fromEntries(ROWS.map((row, i) => [row.type, results[i]]))))
  }, [])

  // Hang kham pha la de TIM KHOA MOI: bo khoa hoc vien da dang ky (da co o "Khoa hoc cua ban").
  // Trang /courses thi VAN hien khoa da dang ky (tim "java" phai thay ca khoa Java dang hoc)
  const enrolledIds = new Set(enrollments.map((item) => item.courseId))
  // Cho biet ai dang xem + danh sach da dang ky roi moi ve hang -> khong nhay: hien khoa roi bien mat
  const ready = rows && enrollmentsReady

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <Hero />

      {isStudent && enrollmentsReady && <ContinueLearning enrollments={enrollments} />}

      {!ready && <p className={mutedTextClass}>Đang tải khóa học...</p>}
      {ready && ROWS.map((row) => {
        const courses = rows[row.type].filter((course) => !enrolledIds.has(course.id)).slice(0, ROW_SIZE)
        return courses.length > 0 && (
          <CourseCarousel key={row.type} title={row.title} viewAllTo="/courses">
            {courses.map((course) => <CourseSummaryCard key={course.id} course={course} />)}
          </CourseCarousel>
        )
      })}

      <div className="mt-4 mb-8 text-center">
        <Link className={`inline-block ${primaryButtonClass}`} to="/courses">
          Xem tất cả khóa học <Icon name="chevron-right" className="text-sm" />
        </Link>
      </div>
    </main>
  )
}

export default HomePage
