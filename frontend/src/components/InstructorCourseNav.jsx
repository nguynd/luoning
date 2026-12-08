import { Link, NavLink } from 'react-router-dom'
import { STATUS_LABELS, statusColorClass } from '../utils/courseStatus'
import { formatPrice } from '../utils/format'
import { courseUrl } from '../utils/slug'
import CourseThumbnail from './CourseThumbnail'
import Icon from './Icon'

// Khung chung cho cac trang quan ly 1 khoa cua giang vien: dai toi tren cung (giong dau trang chi tiet khoa
// cua hoc vien) gom anh bia nho, ten, trang thai, gia + hang tab; ben duoi la noi dung rieng cua tung tab (children).
// Moi tab la 1 URL rieng (khong phai state) -> F5, nut Back, gui link deu dung tab
function InstructorCourseNav({ course, children }) {
  const base = `/instructor/courses/${course.id}`
  const tabs = [
    { to: base, label: 'Thông tin & bài giảng', icon: 'edit', end: true }, // end: chi sang khi dung URL nay, khong sang o /questions
    { to: `${base}/questions`, label: 'Ngân hàng câu hỏi', icon: 'clipboard' },
    { to: `${base}/exams`, label: 'Đề thi', icon: 'file-text' },
    { to: `${base}/students`, label: 'Học viên', icon: 'users' },
    { to: `${base}/live`, label: 'Lớp trực tuyến', icon: 'video' },
    { to: `${base}/qna`, label: 'Hỏi đáp', icon: 'circle-question' },
    { to: `${base}/updates`, label: 'Cập nhật', icon: 'bullhorn' },
  ]

  return (
    <>
      <section className="bg-slate-900 text-white dark:border-b dark:border-slate-800">
        <div className="mx-auto max-w-6xl px-4 pt-6">
          <p className="text-sm">
            <Link className="text-teal-300 hover:underline" to="/instructor/courses">Khóa học của tôi</Link>
            <span className="mx-2 text-slate-500">/</span>
            <span className="text-slate-300">Quản lý khóa học</span>
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <div className="hidden w-32 shrink-0 overflow-hidden rounded-md sm:block">
              <CourseThumbnail url={course.thumbnailUrl} title={course.title} category={course.category} eager />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-bold wrap-anywhere lg:text-3xl">{course.title}</h1>
              <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-300">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusColorClass(course.status)}`}>
                  {STATUS_LABELS[course.status]}
                </span>
                {course.categoryLabel && <span>{course.categoryLabel}</span>}
                <span>{formatPrice(course.price)}</span>
              </p>
            </div>
            <Link className="shrink-0 rounded-md border border-slate-500 px-3 py-2 text-sm font-semibold hover:bg-white/10"
              to={courseUrl(course.id, course.title)}>
              <Icon name="eye" className="mr-1.5" />Xem như học viên
            </Link>
          </div>

          {/* overflow-x-auto: man hinh hep -> vuot ngang. overflow-y-hidden: tranh thanh cuon doc do vien 2px */}
          <nav className="mt-5 flex gap-1 overflow-x-auto overflow-y-hidden [scrollbar-width:none]" aria-label="Quản lý khóa học">
            {tabs.map((tab) => (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  `flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium whitespace-nowrap ${isActive
                    ? 'border-teal-400 text-white'
                    : 'border-transparent text-slate-300 hover:text-white'}`
                }
              >
                <Icon name={tab.icon} />
                {tab.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </>
  )
}

export default InstructorCourseNav
