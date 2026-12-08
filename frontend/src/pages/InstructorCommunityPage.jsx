import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import client from '../api/client'
import AnnouncementsTab from '../components/AnnouncementsTab'
import ErrorAlert from '../components/ErrorAlert'
import Icon from '../components/Icon'
import InstructorCourseNav from '../components/InstructorCourseNav'
import QnaTab from '../components/QnaTab'
import { useAuth } from '../context/AuthContext'
import { cardClass, mutedTextClass } from '../styles'
import { isNotFoundError } from '../utils/errors'
import { parseIdParam } from '../utils/slug'
import NotFoundPage from './NotFoundPage'

// 2 tab "Hoi dap" va "Cap nhat" trong trang quan ly khoa cua giang vien.
// Dung lai DUNG component cua trang hoc (QnaTab, AnnouncementsTab) -> 1 noi sua, 2 noi doi theo.
// section: 'qna' | 'updates'
function InstructorCommunityPage({ section }) {
  const { courseId: courseParam } = useParams()
  const courseId = parseIdParam(courseParam)
  const { user } = useAuth()
  // { id, course, lessons }: luu kem id -> doi khoa thi du lieu cu tu het hieu luc
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (courseId === null) {
      return
    }
    Promise.all([client.get(`/courses/${courseId}`), client.get(`/courses/${courseId}/lessons`)])
      .then(([courseResponse, lessonsResponse]) => {
        setData({ id: courseId, course: courseResponse.data, lessons: lessonsResponse.data })
        setError(null)
      })
      .catch((err) => setError(err))
  }, [courseId])

  if (courseId === null || isNotFoundError(error)) {
    return <NotFoundPage />
  }
  if (error) {
    return <main className="mx-auto max-w-6xl px-4 py-8"><ErrorAlert error={error} fallback="Không tải được khóa học" /></main>
  }
  if (data?.id !== courseId) {
    return <main className={`mx-auto max-w-6xl px-4 py-8 ${mutedTextClass}`}>Đang tải...</main>
  }

  // Trang nay nam sau RequireRole INSTRUCTOR/ADMIN; chu khoa hoac admin deu la nguoi quan ly
  const isModerator = user?.id === data.course.instructorId || user?.role === 'ADMIN'

  return (
    <InstructorCourseNav course={data.course}>
      {/* Cot noi dung + cot goi y ben phai: khong de 1 khung trang rong voi noi dung bi bo o giua */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section className={cardClass}>
          {section === 'qna'
            ? <QnaTab courseId={courseId} lessons={data.lessons} user={user} isModerator={isModerator} />
            : <AnnouncementsTab courseId={courseId} isModerator={isModerator} />}
        </section>
        <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
          <div className={cardClass}>
            <h2 className="mb-2 flex items-center gap-2 font-semibold">
              <Icon name={section === 'qna' ? 'circle-question' : 'bullhorn'} className="text-brand-700 dark:text-brand-400" />
              {section === 'qna' ? 'Hỏi đáp' : 'Cập nhật'}
            </h2>
            {section === 'qna' ? (
              <ul className={`list-disc space-y-1.5 pl-5 text-sm ${mutedTextClass}`}>
                <li>Lọc <strong>"Chưa có trả lời"</strong> để xem câu nào đang chờ bạn.</li>
                <li>Câu trả lời của bạn có nhãn <strong>Giảng viên</strong>; người hỏi nhận thông báo chuông.</li>
                <li>Đánh dấu <strong>Đã giải đáp</strong> để học viên khác tìm được câu trả lời đúng.</li>
              </ul>
            ) : (
              <ul className={`list-disc space-y-1.5 pl-5 text-sm ${mutedTextClass}`}>
                <li>Mỗi cập nhật gửi thông báo chuông tới <strong>{data.course.stats?.studentCount ?? 0} học viên</strong> của khóa.</li>
                <li>Dùng để báo lịch live, tài liệu mới, thay đổi nội dung...</li>
                <li>Học viên xem lại ở tab Cập nhật trong trang học.</li>
              </ul>
            )}
          </div>
        </aside>
      </div>
    </InstructorCourseNav>
  )
}

export default InstructorCommunityPage
