import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { mutedTextClass } from '../styles'

// Bao ve mot nhom trang theo vai tro.
// Chi la lop giao dien (an trang cho dung nguoi): quyen THAT van do backend kiem tra.
function RequireRole({ roles }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  // Dang hoi backend token con dung khong -> chua biet ai dang nhap, dung vo doan
  if (loading) {
    return <p className={`mx-auto max-w-5xl px-4 py-8 ${mutedTextClass}`}>Đang tải...</p>
  }

  // Chua dang nhap -> sang trang dang nhap, nho lai trang dang muon vao de quay lai sau
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (!roles.includes(user.role)) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-16 text-center">
        <h1 className="mb-2 text-2xl font-bold">Bạn không có quyền truy cập trang này</h1>
        <p className={mutedTextClass}>Trang này chỉ dành cho tài khoản có vai trò phù hợp.</p>
      </main>
    )
  }

  // Dung vai tro -> hien trang con (cac <Route> long ben trong)
  return <Outlet />
}

export default RequireRole
