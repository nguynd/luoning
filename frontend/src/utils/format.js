export function formatPrice(price) {
  return price === 0 ? 'Miễn phí' : `${price.toLocaleString('vi-VN')} ₫`
}

export function formatDuration(seconds) {
  if (seconds == null) {
    return ''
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
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours === 0) {
    return `${minutes} phút`
  }
  return minutes === 0 ? `${hours} giờ` : `${hours} giờ ${minutes} phút`
}
