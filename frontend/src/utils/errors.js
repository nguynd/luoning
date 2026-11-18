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

// Loi khi tai 1 trang theo URL ma nghia la "URL nay khong tro toi thu gi co that":
// - 404: id khong ton tai (vd /courses/9999) hoac khoa con nhap (backend an di bang 404)
// - 400: id/tham so sai kieu (vd /courses/abc, ?category=IT da bi bo)
// -> hien trang 404 thay vi bao loi ky thuat
export function isNotFoundError(err) {
  const status = err?.response?.status
  return status === 404 || status === 400
}
