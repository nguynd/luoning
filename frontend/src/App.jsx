import { Route, Routes } from 'react-router-dom'
import Header from './components/Header'
import RequireRole from './components/RequireRole'
import CourseDetailPage from './pages/CourseDetailPage'
import CourseListPage from './pages/CourseListPage'
import InstructorDashboardPage from './pages/InstructorDashboardPage'
import LessonPage from './pages/LessonPage'
import LoginPage from './pages/LoginPage'
import MyCoursesPage from './pages/MyCoursesPage'
import NotFoundPage from './pages/NotFoundPage'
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
        </Route>

        {/* Khong khop route nao o tren */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  )
}

export default App
