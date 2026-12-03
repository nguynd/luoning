import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import client from '../api/client'
import AnnouncementsTab from '../components/AnnouncementsTab'
import ErrorAlert from '../components/ErrorAlert'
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
    <main className="mx-auto max-w-6xl px-4 py-8">
      <InstructorCourseNav course={data.course} />
      <section className={cardClass}>
        {/* Cot giua 3xl giong tab o trang hoc: doc de, khong trai dai het man hinh */}
        <div className="mx-auto max-w-3xl">
          {section === 'qna'
            ? <QnaTab courseId={courseId} lessons={data.lessons} user={user} isModerator={isModerator} />
            : <AnnouncementsTab courseId={courseId} isModerator={isModerator} />}
        </div>
      </section>
    </main>
  )
}

export default InstructorCommunityPage
