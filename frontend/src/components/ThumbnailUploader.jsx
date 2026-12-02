import { useState } from 'react'
import client from '../api/client'
import CourseThumbnail from './CourseThumbnail'
import ErrorAlert from './ErrorAlert'
import { dangerButtonClass, mutedTextClass, secondaryButtonClass } from '../styles'

// Anh bia hien toi da ~1280px (trang chi tiet). Anh dien thoai 4000x3000 (~5 MB) -> thu nho
// truoc khi gui: tai nhanh hon, khong vuot gioi han 5 MB cua server, trang chu nhe hon
const MAX_WIDTH = 1280
const JPEG_QUALITY = 0.85
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']

// Thu nho anh bang <canvas> NGAY TRONG TRINH DUYET (khong can thu vien).
// Tra ve Blob JPEG. Anh nho hon MAX_WIDTH thi giu kich thuoc, van nen lai.
async function resizeImage(file) {
  // createImageBitmap: giai ma anh thanh pixel (loi neu file khong phai anh that)
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_WIDTH / bitmap.width)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)

  const ctx = canvas.getContext('2d')
  // JPEG khong co nen trong suot: PNG trong suot se thanh nen DEN -> to trang truoc
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close() // giai phong bo nho anh goc (anh lon co the vai chuc MB pixel)

  // toBlob dung callback -> boc thanh Promise de dung await
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Không nén được ảnh'))),
      'image/jpeg',
      JPEG_QUALITY,
    )
  })
}

// onChange(course): bao trang cha khoa hoc moi (thumbnailUrl doi)
function ThumbnailUploader({ course, onChange }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function handleFile(event) {
    const file = event.target.files[0]
    event.target.value = '' // chon lai cung file van kich hoat onChange (cau 105)
    if (!file) {
      return
    }
    if (!ACCEPTED.includes(file.type)) {
      setError('Chỉ chấp nhận ảnh JPG, PNG hoặc WEBP')
      return
    }
    setError(null)
    setBusy(true)
    try {
      const blob = await resizeImage(file)
      const form = new FormData()
      // Blob khong co ten file -> dat ten .jpg cho server (server van kiem tra magic bytes)
      form.append('file', blob, 'thumbnail.jpg')
      const response = await client.post(`/courses/${course.id}/thumbnail`, form)
      onChange(response.data)
    } catch (err) {
      setError(err.response ? err : 'Không đọc được ảnh. Hãy thử ảnh khác.')
    } finally {
      setBusy(false)
    }
  }

  async function handleRemove() {
    setError(null)
    setBusy(true)
    try {
      const response = await client.delete(`/courses/${course.id}/thumbnail`)
      onChange(response.data)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mb-6">
      <p className="mb-2 text-sm font-semibold">Ảnh bìa</p>
      <ErrorAlert error={error} fallback="Không tải được ảnh bìa" />
      <div className="grid gap-4 sm:grid-cols-[240px_1fr] sm:items-center">
        <CourseThumbnail className="rounded-md" url={course.thumbnailUrl} title={course.title} category={course.category} eager />
        <div>
          <p className={`mb-3 text-sm ${mutedTextClass}`}>
            Tỉ lệ 16:9 hiển thị đẹp nhất (ví dụ 1280×720). Ảnh lớn được tự thu nhỏ trước khi tải lên.
          </p>
          <div className="flex flex-wrap gap-3">
            <label className={`${secondaryButtonClass} ${busy ? 'pointer-events-none opacity-60' : ''}`}>
              {busy ? 'Đang xử lý...' : course.thumbnailUrl ? 'Đổi ảnh' : 'Tải ảnh lên'}
              <input className="hidden" type="file" accept={ACCEPTED.join(',')} disabled={busy} onChange={handleFile} />
            </label>
            {course.thumbnailUrl && (
              <button className={dangerButtonClass} type="button" disabled={busy} onClick={handleRemove}>
                Xóa ảnh
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default ThumbnailUploader
