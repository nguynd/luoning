import { useEffect, useState } from 'react'
import client from '../api/client'
import { dangerButtonClass, mutedTextClass, secondaryButtonClass } from '../styles'
import { getErrorMessage } from '../utils/errors'
import { MAX_MATERIAL_MB, formatFileSize, openMaterial } from '../utils/materials'
import { useConfirm } from '../context/DialogContext'

const MAX_PER_LESSON = 10 // trung LessonMaterial.MAX_PER_LESSON
const small = 'px-2 py-1 text-xs'

// Giang vien quan ly tai lieu PDF cua 1 bai (M2), mo ngay duoi dong bai trong LessonManager.
// onCountChange: bao so tai lieu de dong bai hien "Tai lieu (3)"
function LessonMaterialsPanel({ courseId, lessonId, onCountChange }) {
  const confirm = useConfirm()
  const [materials, setMaterials] = useState(null)
  const [error, setError] = useState(null)
  const [percent, setPercent] = useState(null) // dang tai len: 0-100
  const [busyId, setBusyId] = useState(null)
  const base = `/courses/${courseId}/lessons/${lessonId}/materials`

  useEffect(() => {
    client.get(base)
      .then((response) => setMaterials(response.data))
      .catch((err) => setError(getErrorMessage(err, 'Không tải được tài liệu')))
  }, [base])

  useEffect(() => {
    if (materials) {
      onCountChange(materials.length)
    }
  }, [materials, onCountChange])

  async function handleUpload(event) {
    const file = event.target.files[0]
    event.target.value = '' // chon lai cung file van kich hoat onChange (cau 105)
    if (!file) {
      return
    }
    setError(null)
    // Kiem tra som cho nhanh (khong phai bao mat: backend kiem tra %PDF- va dung luong)
    if (file.size > MAX_MATERIAL_MB * 1024 * 1024) {
      setError(`Tài liệu tối đa ${MAX_MATERIAL_MB} MB`)
      return
    }
    setPercent(0)
    try {
      const form = new FormData()
      form.append('file', file)
      const response = await client.post(base, form, {
        onUploadProgress: (progress) => progress.total && setPercent(Math.round((progress.loaded * 100) / progress.total)),
      })
      setMaterials((prev) => [...prev, response.data])
    } catch (err) {
      setError(getErrorMessage(err, 'Không tải lên được tài liệu')) // "Chi chap nhan file PDF"...
    } finally {
      setPercent(null)
    }
  }

  async function handleDelete(material) {
    if (!(await confirm({ title: 'Xóa tài liệu?', message: `"${material.title}" sẽ bị xóa, học viên không tải được nữa.`, confirmLabel: 'Xóa', danger: true }))) {
      return
    }
    setBusyId(material.id)
    setError(null)
    try {
      await client.delete(`${base}/${material.id}`)
      setMaterials((prev) => prev.filter((item) => item.id !== material.id))
    } catch (err) {
      setError(getErrorMessage(err, 'Không xóa được tài liệu'))
    } finally {
      setBusyId(null)
    }
  }

  async function handleOpen(material) {
    setError(null)
    try {
      await openMaterial(courseId, lessonId, material)
    } catch (err) {
      setError(getErrorMessage(err, 'Không mở được tài liệu'))
    }
  }

  if (!materials) {
    return <p className={`text-sm ${error ? 'text-red-700 dark:text-red-300' : mutedTextClass}`}>{error || 'Đang tải tài liệu...'}</p>
  }

  const full = materials.length >= MAX_PER_LESSON
  return (
    <div className="rounded-md bg-slate-50 p-3 dark:bg-slate-900">
      {materials.length === 0 && <p className={`mb-2 text-sm ${mutedTextClass}`}>Chưa có tài liệu.</p>}
      <ul className="mb-2 space-y-1">
        {materials.map((material) => (
          <li key={material.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="min-w-0 wrap-anywhere">{material.title} <span className={mutedTextClass}>· {formatFileSize(material.sizeBytes)}</span></span>
            <span className="flex gap-2">
              <button className={`${secondaryButtonClass} ${small}`} type="button" onClick={() => handleOpen(material)}>Xem</button>
              <button className={`${dangerButtonClass} ${small}`} type="button" disabled={busyId === material.id}
                onClick={() => handleDelete(material)}>Xóa</button>
            </span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <label className={`${secondaryButtonClass} ${small} ${percent !== null || full ? 'pointer-events-none opacity-60' : ''}`}>
          {percent !== null ? `Đang tải lên... ${percent}%` : '+ Thêm tài liệu PDF'}
          <input className="hidden" type="file" accept="application/pdf,.pdf" disabled={percent !== null || full} onChange={handleUpload} />
        </label>
        <span className={`text-xs ${mutedTextClass}`}>
          {full ? `Đã đủ ${MAX_PER_LESSON} tài liệu` : `PDF, tối đa ${MAX_MATERIAL_MB} MB, ${MAX_PER_LESSON} tài liệu mỗi bài`}
        </span>
      </div>
      {error && <p className="mt-2 text-sm text-red-700 dark:text-red-300" role="alert">{error}</p>}
    </div>
  )
}

export default LessonMaterialsPanel
