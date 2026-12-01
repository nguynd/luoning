import client from '../api/client'

export const MAX_MATERIAL_MB = 20 // trung app.storage.material-max-size (backend van kiem tra lai)

// 125 -> "125 B"; 2400000 -> "2,3 MB"
export function formatFileSize(bytes) {
  if (bytes < 1024) {
    return `${bytes} B`
  }
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`
  }
  return `${(bytes / 1024 / 1024).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} MB`
}

// Mo (tab moi) hoac tai ve 1 tai lieu PDF.
// <a href> khong gan duoc header Authorization -> tai bang axios (kem JWT) thanh blob,
// tao URL tam "blob:..." tro toi du lieu trong bo nho trinh duyet roi moi mo / tai.
export async function openMaterial(courseId, lessonId, material, download = false) {
  // Mo tab TRONG ngay luc bam (truoc await): mo sau await thi trinh duyet coi la popup tu y -> chan
  const tab = download ? null : window.open('', '_blank')
  try {
    const response = await client.get(`/courses/${courseId}/lessons/${lessonId}/materials/${material.id}/file`,
      { responseType: 'blob' })
    const url = URL.createObjectURL(response.data)
    if (download) {
      const link = document.createElement('a')
      link.href = url
      link.download = material.title // ten file khi luu = ten goc (giu dau tieng Viet)
      link.click()
    } else if (tab) {
      tab.location.href = url
    }
    // Giai phong bo nho sau khi tab / hop luu da doc xong (khong thu hoi ngay: tab moi chua kip tai)
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  } catch (err) {
    tab?.close()
    throw err
  }
}
