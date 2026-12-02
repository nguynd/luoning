import { useEffect, useState } from 'react'
import client from '../api/client'
import { mutedTextClass, secondaryButtonClass } from '../styles'
import { getErrorMessage } from '../utils/errors'
import { formatFileSize, openMaterial } from '../utils/materials'

// Tai lieu PDF cua bai dang hoc (M2), hien duoi video. Chi goi khi nguoi xem co quyen day du
// (khach xem bai "xem thu" nhan 401 -> trang hoc khong render component nay)
// bare: nam trong tab cua trang hoc -> bo khung the (tab da la 1 khoi rieng, giong Udemy)
function LessonMaterials({ courseId, lessonId, emptyText, bare = false }) {
  const [state, setState] = useState({ lessonId: null, materials: [] })
  const [error, setError] = useState(null)

  useEffect(() => {
    client.get(`/courses/${courseId}/lessons/${lessonId}/materials`)
      .then((response) => setState({ lessonId, materials: response.data }))
      .catch(() => setState({ lessonId, materials: [] })) // loi -> an khoi, video van xem binh thuong
  }, [courseId, lessonId])

  // Chuyen sang bai khac: danh sach cu khong thuoc bai nay -> an cho toi khi tai xong
  const materials = state.lessonId === lessonId ? state.materials : []
  if (materials.length === 0) {
    // Chi bao "chua co" khi da tai xong dung bai nay (dang tai thi chua ket luan)
    return emptyText && state.lessonId === lessonId ? <p className="text-slate-500 dark:text-slate-400">{emptyText}</p> : null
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
    <section className={bare ? '' : 'mt-4 rounded-lg border border-slate-200 p-4 dark:border-slate-700'} aria-label="Tài liệu bài học">
      <h2 className={bare ? 'mb-4 text-xl font-bold' : 'mb-2 font-semibold'}>Tài liệu bài học</h2>
      <ul className="space-y-2">
        {materials.map((material) => (
          <li key={material.id} className="flex flex-wrap items-center justify-between gap-2">
            <span className="min-w-0 wrap-anywhere">
              {material.title} <span className={`text-sm ${mutedTextClass}`}>· {formatFileSize(material.sizeBytes)}</span>
            </span>
            <span className="flex gap-2">
              <button className={`${secondaryButtonClass} text-sm`} type="button" onClick={() => handle(material, false)}>Xem</button>
              <button className={`${secondaryButtonClass} text-sm`} type="button" onClick={() => handle(material, true)}>Tải về</button>
            </span>
          </li>
        ))}
      </ul>
      {error && <p className="mt-2 text-sm text-red-700 dark:text-red-300" role="alert">{error}</p>}
    </section>
  )
}

export default LessonMaterials
