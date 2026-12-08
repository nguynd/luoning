import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import client from '../api/client'
import ErrorAlert from '../components/ErrorAlert'
import MonthlyBarChart from '../components/MonthlyBarChart'
import StatTile from '../components/StatTile'
import { cardClass, mutedTextClass, primaryButtonClass } from '../styles'
import { STATUS_LABELS, statusBadgeClass } from '../utils/courseStatus'

// Dashboard giang vien (D2): trang dau tien khi vao /instructor.
// 4 the so lieu -> bieu do cot doanh thu 12 thang -> bang tung khoa. Du lieu: GET /instructor/dashboard (D1)
function InstructorDashboardPage() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let ignore = false
    client.get('/instructor/dashboard')
      .then((response) => {
        if (!ignore) {
          setData(response.data)
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err)
        }
      })
    return () => {
      ignore = true
    }
  }, [])

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Tổng quan</h1>
          <p className={mutedTextClass}>Số liệu các khóa học của bạn.</p>
        </div>
        <Link className={primaryButtonClass} to="/instructor/courses">Quản lý khóa học</Link>
      </div>

      <ErrorAlert error={error} fallback="Không tải được số liệu" />
      {!data && !error && <p className={mutedTextClass}>Đang tải số liệu...</p>}
      {data && data.summary.totalCourses === 0 && (
        <div className={`${cardClass} text-center`}>
          <p className="mb-4">Bạn chưa có khóa học nào. Tạo khóa đầu tiên để bắt đầu nhận học viên.</p>
          <Link className={primaryButtonClass} to="/instructor/courses">Tạo khóa học</Link>
        </div>
      )}
      {data && data.summary.totalCourses > 0 && (
        <>
          <SummaryTiles summary={data.summary} />
          <RevenueChart monthly={data.monthly} />
          <CourseTable courses={data.courses} />
        </>
      )}
    </main>
  )
}

// ===== Dinh dang so =====

function formatMoney(value) {
  return `${Math.round(value).toLocaleString('vi-VN')} ₫`
}

// Truc doc gon: 500000 -> "500k", 1500000 -> "1,5 tr"
function formatCompact(value) {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tr`
  }
  if (value >= 1000) {
    return `${(value / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 0 })}k`
  }
  return String(value)
}

function formatRating(value) {
  return value.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}

// ===== 4 the so lieu =====

function SummaryTiles({ summary }) {
  return (
    <section aria-label="Số liệu chính" className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatTile label="Tổng doanh thu" value={formatMoney(summary.totalRevenue)} detail="Từ các khóa trả phí" />
      <StatTile
        label="Học viên"
        value={summary.totalStudents.toLocaleString('vi-VN')}
        detail={`${summary.totalEnrollments} lượt đăng ký · +${summary.newEnrollments30Days} trong 30 ngày`}
      />
      <StatTile
        label="Đánh giá trung bình"
        value={summary.averageRating == null ? 'Chưa có' : `${formatRating(summary.averageRating)} ★`}
        detail={`${summary.reviewCount} lượt đánh giá`}
      />
      <StatTile
        label="Khóa học đang bán"
        value={summary.publishedCourses}
        detail={`Trên tổng ${summary.totalCourses} khóa`}
      />
    </section>
  )
}

// ===== Bieu do cot doanh thu (component dung chung MonthlyBarChart) =====

function RevenueChart({ monthly }) {
  const total = monthly.reduce((sum, m) => sum + m.revenue, 0)
  return (
    <MonthlyBarChart
      title="Doanh thu 12 tháng gần nhất"
      subtitle={`Tổng: ${formatMoney(total)} · theo ngày học viên đăng ký (giờ Việt Nam)`}
      ariaLabel="Doanh thu theo tháng"
      monthly={monthly}
      getValue={(m) => m.revenue}
      formatValue={formatMoney}
      formatTick={formatCompact}
      detail={(m) => `${m.enrollments} lượt đăng ký`}
      emptyTop={1_000_000}
      columns={[
        { header: 'Lượt đăng ký', render: (m) => m.enrollments },
        { header: 'Doanh thu', render: (m) => formatMoney(m.revenue) },
      ]}
    />
  )
}

// ===== Bang tung khoa =====

const COLLAPSED_ROWS = 8

function CourseTable({ courses }) {
  const [expanded, setExpanded] = useState(false)
  const rows = expanded ? courses : courses.slice(0, COLLAPSED_ROWS)

  return (
    <section className={cardClass}>
      <h2 className="mb-1 text-xl font-bold">Theo từng khóa học</h2>
      <p className={`mb-4 text-sm ${mutedTextClass}`}>Sắp xếp theo số học viên. Bấm tên khóa để quản lý.</p>
      <div className="overflow-x-auto">
        {/* min-w: man hinh hep -> bang cuon ngang (overflow-x-auto) thay vi bop ten khoa thanh tung chu */}
        <table className="w-full min-w-xl text-sm">
          <thead>
            <tr className={`border-b border-slate-200 text-left dark:border-slate-700 ${mutedTextClass}`}>
              <th className="py-2 pr-4 font-medium">Khóa học</th>
              <th className="py-2 pr-4 font-medium">Trạng thái</th>
              <th className="py-2 pr-4 text-right font-medium">Học viên</th>
              <th className="py-2 pr-4 text-right font-medium">Doanh thu</th>
              <th className="py-2 text-right font-medium">Đánh giá</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {rows.map((course) => (
              <tr key={course.id}>
                <td className="max-w-xs py-3 pr-4">
                  <Link className="font-medium wrap-anywhere hover:text-brand-700 hover:underline dark:hover:text-brand-400"
                    to={`/instructor/courses/${course.id}`}>
                    {course.title}
                  </Link>
                </td>
                <td className="py-3 pr-4"><span className={statusBadgeClass(course.status)}>{STATUS_LABELS[course.status]}</span></td>
                <td className="py-3 pr-4 text-right tabular-nums">{course.students}</td>
                <td className="py-3 pr-4 text-right tabular-nums whitespace-nowrap">{formatMoney(course.revenue)}</td>
                <td className="py-3 text-right tabular-nums whitespace-nowrap">
                  {course.averageRating == null
                    ? <span className={mutedTextClass}>—</span>
                    : <>{formatRating(course.averageRating)} ★ <span className={mutedTextClass}>({course.reviewCount})</span></>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {courses.length > COLLAPSED_ROWS && (
        <button className="mt-3 cursor-pointer text-sm font-semibold text-brand-700 hover:underline dark:text-brand-400"
          type="button" onClick={() => setExpanded((value) => !value)}>
          {expanded ? 'Thu gọn' : `Xem tất cả ${courses.length} khóa`}
        </button>
      )}
    </section>
  )
}

export default InstructorDashboardPage
