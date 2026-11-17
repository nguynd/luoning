import { mutedTextClass, secondaryButtonClass } from '../styles'

// Thanh chuyen trang dung chung. page bat dau tu 0 (giong backend), hien cho nguoi dung tu 1.
function Pagination({ page, totalPages, onChange }) {
  // Chi co 1 trang (hoac khong co gi) -> khong can thanh chuyen trang
  if (totalPages <= 1) {
    return null
  }

  return (
    <nav className="mt-6 flex items-center justify-center gap-4">
      <button className={secondaryButtonClass} type="button" aria-label="Trang trước" disabled={page <= 0} onClick={() => onChange(page - 1)}>
        ← Trước
      </button>
      <span className={mutedTextClass}>Trang {page + 1} / {totalPages}</span>
      <button className={secondaryButtonClass} type="button" aria-label="Trang sau" disabled={page >= totalPages - 1} onClick={() => onChange(page + 1)}>
        Sau →
      </button>
    </nav>
  )
}

export default Pagination
