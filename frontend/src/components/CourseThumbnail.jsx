import { useState } from 'react'
import { assetUrl } from '../utils/assets'
import { categoryIcon } from '../utils/categories'
import Icon from './Icon'

// Anh bia ty le 16:9. Chua co anh (hoac anh loi) -> nen mau thuong hieu + icon RIENG CUA LINH VUC
// (Lap trinh, Web...): gon mat ma van phan biet duoc khoa thuoc linh vuc nao
// eager: anh chac chan hien ngay khi mo trang (dau trang chi tiet) -> tai ngay, khong lazy
function CourseThumbnail({ url, title, category, className = '', eager = false }) {
  // Nho URL NAO bi loi, khong chi "co loi hay khong".
  // Doi anh (URL moi) -> failedSrc khong con trung src -> tu thu tai anh moi, khong can useEffect reset
  const [failedSrc, setFailedSrc] = useState(null)
  const src = assetUrl(url)

  if (!src || failedSrc === src) {
    return (
      <div className={`flex aspect-video items-center justify-center bg-linear-to-br from-brand-600 to-slate-800 ${className}`}>
        <Icon name={categoryIcon(category)} className="text-5xl text-white/90" />
      </div>
    )
  }

  return (
    <img
      className={`aspect-video w-full object-cover ${className}`}
      src={src}
      alt={title}
      loading={eager ? 'eager' : 'lazy'}
      onError={() => setFailedSrc(src)}
    />
  )
}

export default CourseThumbnail
