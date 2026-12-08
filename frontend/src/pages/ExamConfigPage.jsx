import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import client from '../api/client'
import ErrorAlert from '../components/ErrorAlert'
import ExamConfigForm from '../components/ExamConfigForm'
import Icon from '../components/Icon'
import InstructorCourseNav from '../components/InstructorCourseNav'
import { cardClass, mutedTextClass } from '../styles'
import { isNotFoundError } from '../utils/errors'
import { parseIdParam } from '../utils/slug'
import NotFoundPage from './NotFoundPage'

const EXAMS = [
  { type: 'MIDTERM', title: 'Đề giữa kỳ' },
  { type: 'FINAL', title: 'Đề cuối kỳ' },
]

// Cau hinh de giua ky va cuoi ky cua 1 khoa (F3b)
function ExamConfigPage() {
  const { courseId: courseParam } = useParams()
  const courseId = parseIdParam(courseParam)
  const [data, setData] = useState(null) // { course, configs: { MIDTERM, FINAL } }
  const [loadError, setLoadError] = useState(null)

  useEffect(() => {
    if (courseId === null) {
      return
    }
    // API cau hinh chi cho CHU khoa (khac thi 403) -> chan giang vien khac giong trang cau hoi
    Promise.all([
      client.get(`/courses/${courseId}`),
      ...EXAMS.map((exam) => client.get(`/courses/${courseId}/exams/${exam.type}/config`)),
    ])
      .then(([courseResponse, midterm, final]) =>
        setData({ course: courseResponse.data, configs: { MIDTERM: midterm.data, FINAL: final.data } }))
      .catch((err) => setLoadError(err))
  }, [courseId])

  if (courseId === null || isNotFoundError(loadError) || loadError?.response?.status === 403) {
    return <NotFoundPage />
  }
  if (loadError) {
    return <main className="mx-auto max-w-5xl px-4 py-8"><ErrorAlert error={loadError} fallback="Không tải được cấu hình đề thi" /></main>
  }
  if (!data || data.course.id !== courseId) {
    return <main className={`mx-auto max-w-5xl px-4 py-8 ${mutedTextClass}`}>Đang tải...</main>
  }

  return (
    <InstructorCourseNav course={data.course}>
      {/* 2 de canh nhau tren man hinh rong: so sanh nhanh giua ky / cuoi ky */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {EXAMS.map((exam) => (
          // key theo khoa: doi sang khoa khac thi form tao lai, khong giu state cu
          <ExamConfigForm
            key={`${courseId}-${exam.type}`}
            courseId={courseId}
            examType={exam.type}
            title={exam.title}
            initialConfig={data.configs[exam.type]}
          />
        ))}
      </div>

      <section className={`mt-6 ${cardClass}`}>
        <h2 className="mb-2 flex items-center gap-2 font-semibold"><Icon name="info" className="text-brand-700 dark:text-brand-400" />Cách đề thi hoạt động</h2>
        <ul className={`list-disc space-y-1 pl-5 text-sm ${mutedTextClass}`}>
          <li>Đề giữa kỳ lấy câu loại "Giữa kỳ" và "Cả hai"; đề cuối kỳ lấy câu "Cuối kỳ" và "Cả hai". Thiếu câu thì nhập thêm ở tab <Link className="text-brand-700 hover:underline dark:text-brand-400" to={`/instructor/courses/${courseId}/questions`}>Ngân hàng câu hỏi</Link>.</li>
          <li>Học viên được làm lại không giới hạn, hệ thống giữ điểm cao nhất; mỗi lượt bốc ngẫu nhiên một đề mới theo số câu từng mức.</li>
          <li>Đóng đề không ảnh hưởng lượt đang làm dở: học viên vẫn làm tiếp và nộp bài được, chỉ không mở được lượt mới.</li>
        </ul>
      </section>
    </InstructorCourseNav>
  )
}

export default ExamConfigPage
