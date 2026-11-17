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
