import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import Footer from './components/Footer'
import Header from './components/Header'
import RequireRole from './components/RequireRole'
import CourseDetailPage from './pages/CourseDetailPage'
import AdminCoursesPage from './pages/AdminCoursesPage'
import AdminUsersPage from './pages/AdminUsersPage'
import AdminDashboardPage from './pages/AdminDashboardPage'
import AdminReviewPage from './pages/AdminReviewPage'
import HomePage from './pages/HomePage'
import CourseListPage from './pages/CourseListPage'
import CourseStudentsPage from './pages/CourseStudentsPage'
import InstructorCommunityPage from './pages/InstructorCommunityPage'
import ExamPage from './pages/ExamPage'
import ExamResultPage from './pages/ExamResultPage'
import ExamConfigPage from './pages/ExamConfigPage'
import InstructorCourseEditPage from './pages/InstructorCourseEditPage'
import InstructorCoursesPage from './pages/InstructorCoursesPage'
import InstructorDashboardPage from './pages/InstructorDashboardPage'
import LiveSessionsPage from './pages/LiveSessionsPage'
import LessonPage from './pages/LessonPage'
import LearnRedirectPage from './pages/LearnRedirectPage'
import LoginPage from './pages/LoginPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import MyCoursesPage from './pages/MyCoursesPage'
import PaymentHistoryPage from './pages/PaymentHistoryPage'
import PaymentResultPage from './pages/PaymentResultPage'
import NotFoundPage from './pages/NotFoundPage'
import ProfilePage from './pages/ProfilePage'
import QuestionBankPage from './pages/QuestionBankPage'
import RegisterPage from './pages/RegisterPage'

// Tai rieng khi vao lop: livekit-client rat nang, hoc vien chi xem video bai giang khong phai tai
const LiveRoomPage = lazy(() => import('./pages/LiveRoomPage'))

function App() {
  return (
    // min-h-screen + flex-col + phan giua flex-1: trang ngan thi chan trang van nam sat day man hinh
    <div className="flex min-h-screen flex-col">
      <Header />

      <div className="flex-1">
      <Routes>
        {/* Ai cung vao duoc */}
        <Route path="/" element={<HomePage />} />
        <Route path="/courses" element={<CourseListPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/courses/:courseId" element={<CourseDetailPage />} />
        <Route path="/courses/:courseId/lessons/:lessonId" element={<LessonPage />} />
        {/* Link trong thong bao: tro toi khoa, trang nay tu chon bai dang hoc (N2) */}
        <Route path="/courses/:courseId/learn" element={<LearnRedirectPage />} />

        {/* Moi tai khoan da dang nhap: ho so, doi mat khau (A1/A2) */}
        <Route element={<RequireRole roles={['STUDENT', 'INSTRUCTOR', 'ADMIN']} />}>
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        {/* Hoc vien da dang ky + giang vien cua khoa (backend kiem tra them; admin khong vao lop) */}
        <Route element={<RequireRole roles={['STUDENT', 'INSTRUCTOR']} />}>
          <Route path="/courses/:courseId/live/:sessionId" element={<Suspense fallback={<main className="mx-auto max-w-5xl px-4 py-8">Đang tải lớp học...</main>}><LiveRoomPage /></Suspense>} />
        </Route>

        {/* Chi hoc vien */}
        <Route element={<RequireRole roles={['STUDENT']} />}>
          <Route path="/my-courses" element={<MyCoursesPage />} />
          {/* VNPay chuyen trinh duyet ve day sau khi thanh toan (vnp_ReturnUrl) */}
          <Route path="/payment/result" element={<PaymentResultPage />} />
          <Route path="/my-payments" element={<PaymentHistoryPage />} />
          <Route path="/courses/:courseId/exams/:examType" element={<ExamPage />} />
          <Route path="/courses/:courseId/exams/:examType/result" element={<ExamResultPage />} />
        </Route>

        {/* Chi giang vien (va admin) */}
        <Route element={<RequireRole roles={['INSTRUCTOR', 'ADMIN']} />}>
          {/* D2: trang dau tien cua giang vien la so lieu tong quan; danh sach khoa chuyen sang /instructor/courses */}
          <Route path="/instructor" element={<InstructorDashboardPage />} />
          <Route path="/instructor/courses" element={<InstructorCoursesPage />} />
          <Route path="/instructor/courses/:courseId" element={<InstructorCourseEditPage />} />
          <Route path="/instructor/courses/:courseId/questions" element={<QuestionBankPage />} />
          <Route path="/instructor/courses/:courseId/exams" element={<ExamConfigPage />} />
          <Route path="/instructor/courses/:courseId/students" element={<CourseStudentsPage />} />
          <Route path="/instructor/courses/:courseId/live" element={<LiveSessionsPage />} />
          {/* key: 2 URL cung 1 component -> chuyen tab thi tao moi, khong giu state cua tab kia */}
          <Route path="/instructor/courses/:courseId/qna" element={<InstructorCommunityPage key="qna" section="qna" />} />
          <Route path="/instructor/courses/:courseId/updates" element={<InstructorCommunityPage key="updates" section="updates" />} />
        </Route>

        <Route element={<RequireRole roles={['ADMIN']} />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/reviews" element={<AdminReviewPage />} />
          <Route path="/admin/courses" element={<AdminCoursesPage />} />
          <Route path="/admin/users" element={<AdminUsersPage />} />
        </Route>

        {/* Khong khop route nao o tren */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      </div>
      <Footer />
    </div>
  )
}

export default App
