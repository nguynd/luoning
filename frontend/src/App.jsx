import { Route, Routes } from 'react-router-dom'
import Header from './components/Header'
import RequireRole from './components/RequireRole'
import CourseDetailPage from './pages/CourseDetailPage'
import AdminUsersPage from './pages/AdminUsersPage'
import AdminReviewPage from './pages/AdminReviewPage'
import CourseListPage from './pages/CourseListPage'
import CourseStudentsPage from './pages/CourseStudentsPage'
import ExamConfigPage from './pages/ExamConfigPage'
import InstructorCourseEditPage from './pages/InstructorCourseEditPage'
import InstructorDashboardPage from './pages/InstructorDashboardPage'
import LiveSessionsPage from './pages/LiveSessionsPage'
import LessonPage from './pages/LessonPage'
import LoginPage from './pages/LoginPage'
import MyCoursesPage from './pages/MyCoursesPage'
import NotFoundPage from './pages/NotFoundPage'
import QuestionBankPage from './pages/QuestionBankPage'
import RegisterPage from './pages/RegisterPage'

function App() {
  return (
    <>
      <Header />

      <Routes>
        {/* Ai cung vao duoc */}
        <Route path="/" element={<CourseListPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/courses/:courseId" element={<CourseDetailPage />} />
        <Route path="/courses/:courseId/lessons/:lessonId" element={<LessonPage />} />

        {/* Chi hoc vien */}
        <Route element={<RequireRole roles={['STUDENT']} />}>
          <Route path="/my-courses" element={<MyCoursesPage />} />
        </Route>

        {/* Chi giang vien (va admin) */}
        <Route element={<RequireRole roles={['INSTRUCTOR', 'ADMIN']} />}>
          <Route path="/instructor" element={<InstructorDashboardPage />} />
          <Route path="/instructor/courses/:courseId" element={<InstructorCourseEditPage />} />
          <Route path="/instructor/courses/:courseId/questions" element={<QuestionBankPage />} />
          <Route path="/instructor/courses/:courseId/exams" element={<ExamConfigPage />} />
          <Route path="/instructor/courses/:courseId/students" element={<CourseStudentsPage />} />
          <Route path="/instructor/courses/:courseId/live" element={<LiveSessionsPage />} />
        </Route>

        <Route element={<RequireRole roles={['ADMIN']} />}>
          <Route path="/admin/reviews" element={<AdminReviewPage />} />
          <Route path="/admin/users" element={<AdminUsersPage />} />
        </Route>

        {/* Khong khop route nao o tren */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  )
}

export default App
