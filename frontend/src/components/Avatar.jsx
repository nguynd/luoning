import { useState } from 'react'
import { assetUrl } from '../utils/assets'

// Avatar: co anh that (src = avatarUrl tu backend) thi hien anh tron; chua co anh / anh loi -> chu cai dau.
// "Nguyen Quoc Anh" -> "NA" (chu dau cua tu dau + tu cuoi, giong Udemy). Dung cho header, ho so, danh gia, hoi dap
function initials(name) {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) {
    return '?'
  }
  const first = words[0][0]
  const last = words.length > 1 ? words[words.length - 1][0] : ''
  return (first + last).toUpperCase()
}

function Avatar({ name, src, className = 'size-10 text-sm' }) {
  // Giong CourseThumbnail: nho URL NAO bi loi -> doi anh (URL moi, ?v= khac) tu thu tai lai
  const [failedSrc, setFailedSrc] = useState(null)
  const url = assetUrl(src)

  if (url && failedSrc !== url) {
    return (
      <img
        alt=""
        className={`shrink-0 rounded-full object-cover ${className}`}
        loading="lazy"
        src={url}
        onError={() => setFailedSrc(url)}
      />
    )
  }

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
