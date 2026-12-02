// Avatar chu cai dau (chua co anh dai dien): "Nguyen Quoc Anh" -> "NA" (chu dau cua tu dau + tu cuoi, giong Udemy).
// Dung cho danh gia, hoi dap, thong bao
function initials(name) {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) {
    return '?'
  }
  const first = words[0][0]
  const last = words.length > 1 ? words[words.length - 1][0] : ''
  return (first + last).toUpperCase()
}

function Avatar({ name, className = 'size-10 text-sm' }) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full bg-slate-800 font-semibold text-white dark:bg-slate-200 dark:text-slate-900 ${className}`}
    >
      {initials(name)}
    </span>
  )
}

export default Avatar
