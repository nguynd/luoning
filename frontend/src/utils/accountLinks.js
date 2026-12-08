// Cac trang rieng theo vai tro: dung chung cho menu avatar (UserMenu) va cot "Tai khoan" o footer
// -> them / doi trang chi sua 1 cho. end: chi to dam "Tong quan" o dung /instructor
export const PROFILE_LINK = { to: '/profile', label: 'Thông tin tài khoản', icon: 'user' }

export const ROLE_LINKS = {
  STUDENT: [
    { to: '/my-courses', label: 'Khóa học của tôi', icon: 'graduation-cap' },
    { to: '/my-payments', label: 'Lịch sử thanh toán', icon: 'receipt' },
  ],
  INSTRUCTOR: [
    { to: '/instructor', label: 'Tổng quan', icon: 'layers', end: true },
    { to: '/instructor/courses', label: 'Khóa học của tôi', icon: 'book' },
  ],
  ADMIN: [
    { to: '/admin', label: 'Tổng quan', icon: 'layers', end: true },
    { to: '/admin/reviews', label: 'Duyệt khóa học', icon: 'shield-check' },
    { to: '/admin/courses', label: 'Quản lý khóa học', icon: 'book' },
    { to: '/admin/users', label: 'Người dùng', icon: 'users' },
  ],
}

// Trang dau tien sau khi dang nhap (khi khong co trang nao dang cho quay lai):
// giang vien / admin vao thang trang lam viec cua minh, hoc vien ve trang chu de tim khoa hoc.
const HOME_BY_ROLE = { INSTRUCTOR: '/instructor', ADMIN: '/admin' }

export function homeFor(role) {
  return HOME_BY_ROLE[role] ?? '/'
}
