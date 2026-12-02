export function formatPrice(price) {
  return price === 0 ? 'Miễn phí' : `${price.toLocaleString('vi-VN')} ₫`
}

// 24 -> "24 giây"; 97 -> "2 phút". Duoi 1 phut phai hien giay: lam tron 24/60 ra "0 phut" -> trong nhu chua co video
export function formatDuration(seconds) {
  if (seconds == null) {
    return ''
  }
  if (seconds < 60) {
    return `${seconds} giây`
  }
  const minutes = Math.round(seconds / 60)
  return `${minutes} phút`
}

// "2026-11-17T03:15:00Z" -> "17/11/2026" (theo gio Viet Nam cua trinh duyet)
export function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString('vi-VN')
}

// Tong thoi luong khoa hoc: 12000 -> "3 giờ 20 phút", 2700 -> "45 phút", 0 -> ""
export function formatTotalDuration(seconds) {
  if (!seconds) {
    return ''
  }
  const totalMinutes = Math.round(seconds / 60)
  if (totalMinutes === 0) {
    return 'dưới 1 phút' // vd khoa chi co 1 video 13 giay: lam tron ra "0 phut" trong nhu chua co video
  }
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours === 0) {
    return `${minutes} phút`
  }
  return minutes === 0 ? `${hours} giờ` : `${hours} giờ ${minutes} phút`
}

// "2026-11-25T13:00:00Z" -> "20:00 25/11/2026" (gio cua trinh duyet, VN la UTC+7)
export function formatDateTime(isoString) {
  return new Date(isoString).toLocaleString('vi-VN', {
    hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric',
  })
}

// Instant (UTC) -> gia tri cho <input type="datetime-local"> theo GIO DIA PHUONG: "2026-11-25T20:00".
// Khong dung toISOString().slice(0, 16): ra gio UTC -> o input lech 7 tieng
export function toLocalInputValue(isoString) {
  const date = new Date(isoString)
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

// "vua xong" / "5 phut truoc" / "3 gio truoc" / "2 ngay truoc"; qua 30 ngay -> ngay cu the (giong Udemy, Facebook)
export function formatTimeAgo(isoString) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(isoString).getTime()) / 1000))
  if (seconds < 60) {
    return 'vừa xong'
  }
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) {
    return `${minutes} phút trước`
  }
  const hours = Math.floor(minutes / 60)
  if (hours < 24) {
    return `${hours} giờ trước`
  }
  const days = Math.floor(hours / 24)
  return days <= 30 ? `${days} ngày trước` : formatDate(isoString)
}
