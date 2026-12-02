// Luu URL trang danh sach khoa hoc lan cuoi xem (vd "/courses?q=java&page=1") trong sessionStorage:
// - song qua moi cach di chuyen (danh sach -> chi tiet -> bai hoc -> chi tiet), ke ca F5
// - rieng tung tab, dong tab la mat
// try/catch: trinh duyet chan storage (che do rieng tu...) thi bo qua, mac dinh ve /courses
const KEY = 'courseListUrl'

export function rememberCourseListUrl(url) {
  try {
    sessionStorage.setItem(KEY, url)
  } catch {
    // khong luu duoc thi thoi
  }
}

export function lastCourseListUrl() {
  try {
    return sessionStorage.getItem(KEY) ?? '/courses'
  } catch {
    return '/courses'
  }
}
