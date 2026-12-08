import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import client from '../api/client'
import Avatar from '../components/Avatar'
import ErrorAlert from '../components/ErrorAlert'
import MonthlyBarChart from '../components/MonthlyBarChart'
import StatTile from '../components/StatTile'
import { cardClass, mutedTextClass } from '../styles'
import { courseUrl } from '../utils/slug'

const number = (value) => value.toLocaleString('vi-VN')

// Tong quan he thong cho admin (AD2), trang dau tien sau khi admin dang nhap. Du lieu: GET /admin/dashboard (AD1).
// API co tra ve so tien nhung giao dien KHONG hien (he thong chua co mo hinh an chia voi giang vien,
// "doanh thu cua nen tang" chua co dinh nghia ro) -> chi so nguoi dung, khoa hoc, luot dang ky
function AdminDashboardPage() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let ignore = false
    client.get('/admin/dashboard')
      .then((response) => !ignore && setData(response.data))
      .catch((err) => !ignore && setError(err))
    return () => {
      ignore = true
    }
  }, [])

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Tổng quan hệ thống</h1>
        <p className={mutedTextClass}>Người dùng, khóa học và lượt đăng ký học trên toàn hệ thống.</p>
      </div>

      <ErrorAlert error={error} fallback="Không tải được số liệu" />
      {!data && !error && <p className={mutedTextClass}>Đang tải số liệu...</p>}
      {data && (
        <>
          <SummaryTiles data={data} />
          <MonthlyBarChart
            title="Lượt đăng ký học 12 tháng gần nhất"
            subtitle={`Tổng: ${number(data.monthly.reduce((sum, m) => sum + m.enrollments, 0))} lượt · theo giờ Việt Nam`}
            ariaLabel="Lượt đăng ký học theo tháng"
            monthly={data.monthly}
            getValue={(m) => m.enrollments}
            formatValue={(value) => `${number(value)} lượt`}
            formatTick={number}
            integer
            columns={[{ header: 'Lượt đăng ký', render: (m) => number(m.enrollments) }]}
          />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <TopCourses courses={data.topCourses} />
            <TopInstructors instructors={data.topInstructors} />
          </div>
        </>
      )}
    </main>
  )
}

function SummaryTiles({ data }) {
  const { users, courses, learning } = data
  const pending = courses.PENDING_REVIEW
  return (
    <section aria-label="Số liệu chính" className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <StatTile label="Người dùng" value={number(users.total)}
        detail={`${number(users.byRole.STUDENT)} học viên · ${number(users.byRole.INSTRUCTOR)} giảng viên · ${number(users.byRole.ADMIN)} quản trị`} />
      <StatTile label="Hoạt động trong 24 giờ" value={number(users.active24h)}
        detail={`${Math.round((users.active24h / Math.max(users.total, 1)) * 100)}% tổng số tài khoản`} />
      <StatTile label="Tài khoản mới" value={`+${number(users.new30Days)}`}
        detail={`Trong 30 ngày · ${number(users.locked)} tài khoản đang bị khóa`} to="/admin/users" />
      {/* Co khoa cho duyet -> to mau + bam vao toi hang cho (viec admin can lam ngay) */}
      <StatTile label="Khóa học chờ duyệt" value={number(pending)} highlight={pending > 0}
        detail={pending > 0 ? 'Bấm để mở hàng chờ duyệt →' : 'Không có khóa nào đang chờ'} to="/admin/reviews" />
      <StatTile label="Khóa học đang xuất bản" value={number(courses.PUBLISHED)}
        detail={`${number(courses.DRAFT)} bản nháp · ${number(courses.ARCHIVED)} đã gỡ`} to="/admin/courses?status=PUBLISHED" />
      <StatTile label="Lượt đăng ký học" value={number(learning.enrollments)}
        detail={`+${number(learning.newEnrollments30Days)} trong 30 ngày`} />
    </section>
  )
}

function TopCourses({ courses }) {
  return (
    <section className={cardClass}>
      <h2 className="mb-1 text-xl font-bold">Khóa học nhiều học viên nhất</h2>
      <p className={`mb-4 text-sm ${mutedTextClass}`}>Top 5 theo số lượt đăng ký.</p>
      {courses.length === 0 && <p className={mutedTextClass}>Chưa có lượt đăng ký nào.</p>}
      <ol className="divide-y divide-slate-100 dark:divide-slate-700">
        {courses.map((course, index) => (
          <li key={course.courseId} className="flex items-center gap-3 py-2.5">
            <span className={`w-5 shrink-0 text-right font-semibold tabular-nums ${mutedTextClass}`}>{index + 1}</span>
            <div className="min-w-0 flex-1">
              <Link className="block truncate font-medium hover:text-brand-700 hover:underline dark:hover:text-brand-400"
                to={courseUrl(course.courseId, course.title)}>
                {course.title}
              </Link>
              <p className={`truncate text-sm ${mutedTextClass}`}>{course.instructorName}</p>
            </div>
            <span className="shrink-0 text-sm tabular-nums">{number(course.students)} học viên</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

function TopInstructors({ instructors }) {
  return (
    <section className={cardClass}>
      <h2 className="mb-1 text-xl font-bold">Giảng viên nhiều học viên nhất</h2>
      <p className={`mb-4 text-sm ${mutedTextClass}`}>Top 5 theo số học viên (mỗi người tính 1 lần).</p>
      {instructors.length === 0 && <p className={mutedTextClass}>Chưa có lượt đăng ký nào.</p>}
      <ol className="divide-y divide-slate-100 dark:divide-slate-700">
        {instructors.map((instructor, index) => (
          <li key={instructor.instructorId} className="flex items-center gap-3 py-2.5">
            <span className={`w-5 shrink-0 text-right font-semibold tabular-nums ${mutedTextClass}`}>{index + 1}</span>
            <Avatar name={instructor.fullName} src={instructor.avatarUrl} className="size-9 shrink-0 text-xs" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{instructor.fullName}</p>
              <p className={`text-sm ${mutedTextClass}`}>{number(instructor.courses)} khóa có học viên</p>
            </div>
            <span className="shrink-0 text-sm tabular-nums">{number(instructor.students)} học viên</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

export default AdminDashboardPage
