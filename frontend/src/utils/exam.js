export const EXAM_TITLES = { MIDTERM: 'Kiểm tra giữa kỳ', FINAL: 'Kiểm tra cuối kỳ' }
export const EXAM_TYPES = Object.keys(EXAM_TITLES)
export const LETTERS = 'ABCDEF'

// 8.5 -> "8,5"; 10 -> "10" (diem thang 10, toi da 2 chu so thap phan)
export function formatScore(score) {
  return score.toLocaleString('vi-VN', { maximumFractionDigits: 2 })
}

// Giay con lai -> "05:09" hoac "1:02:03"
export function formatCountdown(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  const pad = (n) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}
