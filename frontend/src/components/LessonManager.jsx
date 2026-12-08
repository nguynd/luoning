import { useEffect, useState } from 'react'
import client from '../api/client'
import ErrorAlert from './ErrorAlert'
import { cardClass, dangerButtonClass, inputClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import { formatDuration } from '../utils/format'
import LessonMaterialsPanel from './LessonMaterialsPanel'
import { useConfirm } from '../context/DialogContext'

const smallButton = 'px-2 py-1 text-sm'
// O nhap nam cung hang voi nut: bo khoang cach phia tren cua inputClass
// (them 'mt-0' khong an: Tailwind sinh mt-1.5 SAU mt-0 trong file CSS nen mt-1.5 thang)
const rowInputClass = inputClass.replace('mt-1.5 ', '')

// Quan ly bai giang cua 1 khoa (F2c): them, doi ten, xem thu, sap xep, tai video mp4, xoa.
// onLessonsChange(count): bao trang cha so bai (vd "Gui duyet" can >= 1 bai)
function LessonManager({ courseId, onLessonsChange }) {
  const confirm = useConfirm()
  const [lessons, setLessons] = useState(null)
  const [error, setError] = useState(null)
  const [newTitle, setNewTitle] = useState('')
  const [adding, setAdding] = useState(false)
  const [busyId, setBusyId] = useState(null) // bai dang xu ly -> khoa nut cua rieng bai do
  const [editingId, setEditingId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [upload, setUpload] = useState(null) // { lessonId, percent }
  const [materialsOpenId, setMaterialsOpenId] = useState(null) // bai dang mo khung tai lieu
  const [materialCounts, setMaterialCounts] = useState({}) // { lessonId: so tai lieu } (biet sau khi mo khung)

  useEffect(() => {
    client.get(`/courses/${courseId}/lessons`)
      .then((response) => setLessons(response.data))
      .catch((err) => setError(err))
  }, [courseId])

  // Moi lan danh sach doi -> bao trang cha (nut Gui duyet biet khoa da co bai chua)
  useEffect(() => {
    if (lessons) {
      onLessonsChange?.(lessons.length)
    }
  }, [lessons, onLessonsChange])

  // Chay 1 thao tac tren 1 bai: khoa nut, bat loi, mo khoa
  async function run(lessonId, action) {
    setError(null)
    setBusyId(lessonId)
    try {
      await action()
    } catch (err) {
      setError(err)
    } finally {
      setBusyId(null)
    }
  }

  // Thay 1 bai trong danh sach bang du lieu moi tu server
  function replaceLesson(updated) {
    setLessons((prev) => prev.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)))
  }

  async function handleAdd(event) {
    event.preventDefault()
    setError(null)
    setAdding(true)
    try {
      const response = await client.post(`/courses/${courseId}/lessons`, { title: newTitle.trim() })
      setLessons((prev) => [...prev, response.data]) // backend tu dat so thu tu = cuoi cung
      setNewTitle('')
    } catch (err) {
      setError(err)
    } finally {
      setAdding(false)
    }
  }

  // PUT can title (NotBlank) -> luon gui kem title hien tai. Cac truong khong gui (videoUrl...) = giu nguyen
  function update(lesson, changes) {
    return run(lesson.id, async () => {
      const response = await client.put(`/courses/${courseId}/lessons/${lesson.id}`, { title: lesson.title, ...changes })
      replaceLesson(response.data)
    })
  }

  async function handleRename(event, lesson) {
    event.preventDefault()
    await update(lesson, { title: editTitle.trim() })
    setEditingId(null)
  }

  // Doi cho voi bai ben canh roi gui CA danh sach id theo thu tu moi (backend kiem tra du va dung bai)
  function move(index, direction) {
    const target = index + direction
    const reordered = [...lessons]
    ;[reordered[index], reordered[target]] = [reordered[target], reordered[index]]
    return run(lessons[index].id, async () => {
      const response = await client.put(`/courses/${courseId}/lessons/order`, {
        lessonIds: reordered.map((item) => item.id),
      })
      setLessons(response.data)
    })
  }

  async function handleDelete(lesson) {
    // Xoa bai la xoa luon video va tien do hoc cua hoc vien -> hoi lai
    if (!(await confirm({ title: `Xóa bài "${lesson.title}"?`, message: 'Video, tài liệu và tiến độ học của học viên ở bài này cũng bị xóa. Không hoàn tác được.', confirmLabel: 'Xóa bài', danger: true }))) {
      return
    }
    return run(lesson.id, async () => {
      await client.delete(`/courses/${courseId}/lessons/${lesson.id}`)
      setLessons((prev) => prev.filter((item) => item.id !== lesson.id))
    })
  }

  function handleUpload(event, lesson) {
    const file = event.target.files[0]
    event.target.value = '' // chon lai CUNG file van kich hoat onChange
    if (!file) {
      return
    }
    // Kiem tra som cho nhanh, backend van kiem tra noi dung that (Mp4Duration)
    if (file.type !== 'video/mp4') {
      setError('Chỉ chấp nhận video mp4')
      return
    }
    return run(lesson.id, async () => {
      setUpload({ lessonId: lesson.id, percent: 0 })
      try {
        const form = new FormData()
        form.append('file', file)
        // Video hang tram MB: hien % de giang vien biet dang tai, khong bam lai
        const response = await client.post(`/courses/${courseId}/lessons/${lesson.id}/video`, form, {
          onUploadProgress: (progress) => {
            if (progress.total) {
              setUpload({ lessonId: lesson.id, percent: Math.round((progress.loaded * 100) / progress.total) })
            }
          },
        })
        // Server tu doc thoi luong tu file -> lay so moi
        replaceLesson({ id: lesson.id, durationSeconds: response.data.durationSeconds, hasVideo: true })
      } finally {
        setUpload(null)
      }
    })
  }

  return (
    <section className={cardClass}>
      <h2 className="mb-1 text-lg font-semibold">Bài giảng</h2>
      <p className={`mb-4 text-sm ${mutedTextClass}`}>
        Thời lượng được đọc tự động từ file mp4. Bài "Xem thử" mở cho mọi người, kể cả khách chưa đăng ký.
      </p>

      <ErrorAlert error={error} fallback="Không thực hiện được thao tác với bài giảng" />

      {!lessons && !error && <p className={mutedTextClass}>Đang tải...</p>}
      {lessons?.length === 0 && <p className={`mb-4 ${mutedTextClass}`}>Chưa có bài nào. Thêm bài đầu tiên bên dưới.</p>}

      <ol className="mb-4 divide-y divide-slate-200 dark:divide-slate-700">
        {lessons?.map((lesson, index) => {
          const busy = busyId === lesson.id
          const uploading = upload?.lessonId === lesson.id
          return (
            <li key={lesson.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <div className="min-w-0 flex-1">
                {editingId === lesson.id ? (
                  <form className="flex gap-2" onSubmit={(event) => handleRename(event, lesson)}>
                    <input
                      className={rowInputClass}
                      value={editTitle}
                      onChange={(event) => setEditTitle(event.target.value)}
                      maxLength={200}
                      required
                      autoFocus
                    />
                    <button className={primaryButtonClass} type="submit" disabled={busy}>Lưu</button>
                    <button className={secondaryButtonClass} type="button" onClick={() => setEditingId(null)}>Hủy</button>
                  </form>
                ) : (
                  <>
                    <p className="font-medium wrap-anywhere">{index + 1}. {lesson.title}</p>
                    <p className={`text-sm ${lesson.hasVideo ? mutedTextClass : 'text-amber-700 dark:text-amber-400'}`}>
                      {uploading
                        ? `Đang tải video... ${upload.percent}%`
                        : lesson.hasVideo ? formatDuration(lesson.durationSeconds) : 'Chưa có video'}
                    </p>
                  </>
                )}
              </div>

              {editingId !== lesson.id && (
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex cursor-pointer items-center gap-1.5 text-sm">
                    <input
                      type="checkbox"
                      checked={lesson.preview}
                      disabled={busy}
                      onChange={(event) => update(lesson, { preview: event.target.checked })}
                    />
                    Xem thử
                  </label>
                  <button
                    className={`${secondaryButtonClass} ${smallButton}`}
                    type="button"
                    aria-label="Chuyển lên"
                    disabled={busy || index === 0}
                    onClick={() => move(index, -1)}
                  >↑</button>
                  <button
                    className={`${secondaryButtonClass} ${smallButton}`}
                    type="button"
                    aria-label="Chuyển xuống"
                    disabled={busy || index === lessons.length - 1}
                    onClick={() => move(index, 1)}
                  >↓</button>
                  {/* label boc input file an: bam chu "Tai video" la mo hop chon file */}
                  <label className={`${secondaryButtonClass} ${smallButton} ${busy ? 'pointer-events-none opacity-60' : ''}`}>
                    {lesson.hasVideo ? 'Đổi video' : 'Tải video'}
                    <input className="hidden" type="file" accept="video/mp4" disabled={busy} onChange={(event) => handleUpload(event, lesson)} />
                  </label>
                  <button
                    className={`${secondaryButtonClass} ${smallButton}`}
                    type="button"
                    disabled={busy}
                    onClick={() => { setEditingId(lesson.id); setEditTitle(lesson.title) }}
                  >Đổi tên</button>
                  <button
                    className={`${secondaryButtonClass} ${smallButton}`}
                    type="button"
                    aria-expanded={materialsOpenId === lesson.id}
                    onClick={() => setMaterialsOpenId(materialsOpenId === lesson.id ? null : lesson.id)}
                  >
                    Tài liệu{materialCounts[lesson.id] !== undefined && ` (${materialCounts[lesson.id]})`}
                  </button>
                  <button className={`${dangerButtonClass} ${smallButton}`} type="button" disabled={busy} onClick={() => handleDelete(lesson)}>
                    Xóa
                  </button>
                </div>
              )}
              {/* basis-full: khung tai lieu xuong dong rieng, rong het dong bai */}
              {materialsOpenId === lesson.id && (
                <div className="basis-full">
                  <LessonMaterialsPanel
                    courseId={courseId}
                    lessonId={lesson.id}
                    // Tra lai DUNG object cu neu so khong doi -> React bo qua render, khong lap vo han
                    onCountChange={(count) => setMaterialCounts((prev) => (prev[lesson.id] === count ? prev : { ...prev, [lesson.id]: count }))}
                  />
                </div>
              )}
            </li>
          )
        })}
      </ol>

      <form className="flex gap-2" onSubmit={handleAdd}>
        <input
          className={rowInputClass}
          value={newTitle}
          onChange={(event) => setNewTitle(event.target.value)}
          placeholder="Tên bài mới"
          maxLength={200}
          required
        />
        <button className={`whitespace-nowrap ${primaryButtonClass}`} type="submit" disabled={adding || newTitle.trim() === ''}>
          {adding ? 'Đang thêm...' : 'Thêm bài'}
        </button>
      </form>
    </section>
  )
}

export default LessonManager
