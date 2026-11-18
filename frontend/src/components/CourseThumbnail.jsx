import { useState } from 'react'
import { assetUrl } from '../utils/assets'

// "Java Spring Boot thuc chien" -> "JS"
function initials(title) {
  return title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')
}

// Anh bia ty le 16:9. Chua co anh (hoac anh loi) -> khoi mau + chu cai dau, giao dien khong bi vo
function CourseThumbnail({ url, title, className = '' }) {
  // Nho URL NAO bi loi, khong chi "co loi hay khong".
  // Doi anh (URL moi) -> failedSrc khong con trung src -> tu thu tai anh moi, khong can useEffect reset
  const [failedSrc, setFailedSrc] = useState(null)
  const src = assetUrl(url)

  if (!src || failedSrc === src) {
    return (
      <div className={`flex aspect-video items-center justify-center bg-linear-to-br from-teal-600 to-slate-800 ${className}`}>
        <span className="text-4xl font-bold text-white/90">{initials(title)}</span>
      </div>
    )
  }

  return (
    <img
      className={`aspect-video w-full object-cover ${className}`}
      src={src}
      alt={title}
      loading="lazy"
      onError={() => setFailedSrc(src)}
    />
  )
}

export default CourseThumbnail
