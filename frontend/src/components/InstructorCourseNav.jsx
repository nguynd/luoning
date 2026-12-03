import { Link, NavLink } from 'react-router-dom'
import { courseUrl } from '../utils/slug'

// Thanh tab chung cho cac trang quan ly 1 khoa hoc cua giang vien.
// Moi tab la 1 URL rieng (khong phai state) -> F5, nut Back, gui link deu dung tab
function InstructorCourseNav({ course }) {
  const base = `/instructor/courses/${course.id}`
  const tabs = [
    { to: base, label: 'Thông tin & bài giảng', end: true }, // end: chi sang khi dung URL nay, khong sang o /questions
    { to: `${base}/questions`, label: 'Ngân hàng câu hỏi' },
    { to: `${base}/exams`, label: 'Đề thi' },
    { to: `${base}/students`, label: 'Học viên' },
    { to: `${base}/live`, label: 'Lớp trực tuyến' },
    { to: `${base}/qna`, label: 'Hỏi đáp' },
    { to: `${base}/updates`, label: 'Cập nhật' },
  ]

  return (
    <div className="mb-6">
      <Link className="text-sm text-teal-700 hover:underline dark:text-teal-400" to="/instructor">
        ← Khóa học của tôi
      </Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold wrap-anywhere">{course.title}</h1>
        <Link className="text-sm text-teal-700 hover:underline dark:text-teal-400" to={courseUrl(course.id, course.title)}>
          Xem trang khóa học →
        </Link>
      </div>
      {/* overflow-x-auto: man hinh hep -> vuot ngang. overflow-y-hidden: -mb-px cua tab lam tran 1px -> hien thanh cuon doc */}
      <nav className="mt-4 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200 dark:border-slate-700">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              `-mb-px border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap ${isActive
                ? 'border-teal-700 text-teal-700 dark:border-teal-400 dark:text-teal-400'
                : 'border-transparent hover:text-teal-700 dark:hover:text-teal-400'}`
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export default InstructorCourseNav
