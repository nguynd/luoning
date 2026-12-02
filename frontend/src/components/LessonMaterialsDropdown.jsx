import { useState } from 'react'
import client from '../api/client'
import { mutedTextClass } from '../styles'
import { getErrorMessage } from '../utils/errors'
import { formatFileSize, openMaterial } from '../utils/materials'
import Icon from './Icon'

// Dong "Tai lieu dinh kem: N ▾" duoi 1 bai trong danh sach bai (trang khoa hoc + trang hoc), giong Udemy.
// - count: so tai lieu (backend dem san trong danh sach bai -> khong phai goi API cho tung bai)
// - canOpen: co quyen day du (da dang ky / giang vien / admin). Khong co -> AN HAN (khach khong can biet)
// - Danh sach file chi tai KHI BAM MO lan dau (lazy), roi giu lai: dong/mo lai khong goi API nua
function LessonMaterialsDropdown({ courseId, lessonId, count, canOpen, className = '' }) {
  const [open, setOpen] = useState(false)
  const [materials, setMaterials] = useState(null)
  const [error, setError] = useState(null)

  if (!count || !canOpen) {
    return null
  }

  async function toggle() {
    setOpen((value) => !value)
    if (materials !== null) {
      return
    }
    try {
      const response = await client.get(`/courses/${courseId}/lessons/${lessonId}/materials`)
      setMaterials(response.data)
      setError(null)
    } catch (err) {
      setError(getErrorMessage(err, 'Không tải được tài liệu'))
    }
  }

  async function handle(material, download) {
    setError(null)
    try {
      await openMaterial(courseId, lessonId, material, download)
    } catch (err) {
      setError(getErrorMessage(err, 'Không mở được tài liệu'))
    }
  }

  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={open}
        onClick={toggle}
        className="flex cursor-pointer items-center gap-1.5 rounded px-1 py-0.5 text-xs font-medium text-brand-700 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-950"
      >
        <Icon name="file-text" /> Tài liệu đính kèm: {count}
        <Icon name="chevron-down" className={`text-[10px] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="mt-1 rounded-md border border-slate-200 bg-white py-1 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-800">
          {materials === null && !error && <p className={`px-3 py-1.5 ${mutedTextClass}`}>Đang tải...</p>}
          {materials?.length === 0 && <p className={`px-3 py-1.5 ${mutedTextClass}`}>Không còn tài liệu nào.</p>}
          <ul>
            {materials?.map((material) => (
              <li key={material.id} className="flex items-center gap-1">
                {/* Bam ten: mo xem PDF o tab moi */}
                <button type="button" onClick={() => handle(material, false)}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-3 py-1.5 text-left hover:bg-slate-50 dark:hover:bg-slate-700">
                  <Icon name="file-text" className={`shrink-0 ${mutedTextClass}`} />
                  <span className="min-w-0 wrap-anywhere">{material.title}</span>
                  <span className={`ml-auto shrink-0 text-xs ${mutedTextClass}`}>{formatFileSize(material.sizeBytes)}</span>
                </button>
                <button type="button" onClick={() => handle(material, true)} aria-label={`Tải về ${material.title}`} title="Tải về"
                  className="mr-1 cursor-pointer rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-700 dark:text-slate-400 dark:hover:bg-slate-700">
                  <Icon name="download" />
                </button>
              </li>
            ))}
          </ul>
          {error && <p className="px-3 py-1.5 text-red-700 dark:text-red-300" role="alert">{error}</p>}
        </div>
      )}
    </div>
  )
}

export default LessonMaterialsDropdown
