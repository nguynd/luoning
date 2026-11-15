// Doc loi tu backend theo chuan ProblemDetail: { status, title, detail, errors? }

// Cau thong bao chinh de hien cho nguoi dung
export function getErrorMessage(err, fallback = 'Đã có lỗi xảy ra') {
  // Khong co response = request chua toi duoc server (backend tat, mat mang)
  if (!err?.response) {
    return 'Không kết nối được máy chủ. Bạn kiểm tra backend đã chạy chưa.'
  }
  return err.response.data?.detail ?? fallback
}

// Danh sach loi chi tiet (neu co):
// - loi validation: errors = { title: "...", price: "..." }  -> lay cac gia tri
// - loi import Excel: errors = ["Dong 5: ...", "Dong 7: ..."] -> giu nguyen
export function getErrorDetails(err) {
  const errors = err?.response?.data?.errors
  if (!errors) {
    return []
  }
  return Array.isArray(errors) ? errors : Object.values(errors)
}
