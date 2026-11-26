import { useState } from 'react'
import client from '../api/client'
import { cardClass, inputClass, mutedTextClass, primaryButtonClass } from '../styles'
import ErrorAlert from './ErrorAlert'

const LEVELS = [
  { key: 1, label: 'Dễ' },
  { key: 2, label: 'Trung bình' },
  { key: 3, label: 'Khó' },
]

// O input number de la chuoi: giang vien xoa trang o de go lai ma khong bi ep thanh 0 ngay
function toForm(config) {
  return {
    level1Count: String(config.level1Count),
    level2Count: String(config.level2Count),
    level3Count: String(config.level3Count),
    durationMinutes: String(config.durationMinutes),
    minProgressPercent: String(config.minProgressPercent),
    open: config.open,
  }
}

// Form cau hinh 1 de thi (giua ky hoac cuoi ky). Moi de 1 form rieng, luu rieng
function ExamConfigForm({ courseId, examType, title, initialConfig }) {
  const [config, setConfig] = useState(initialConfig) // ban da luu tren server
  const [form, setForm] = useState(() => toForm(initialConfig))
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const available = [config.availableLevel1, config.availableLevel2, config.availableLevel3]
  const total = LEVELS.reduce((sum, level) => sum + (Number(form[`level${level.key}Count`]) || 0), 0)

  // Ngan hang co the bi xoa bot SAU khi luu cau hinh -> hoc vien bam "Bat dau" se bi 409.
  // Bao truoc cho giang vien thay vi de hoc vien gap loi
  const savedCounts = [config.level1Count, config.level2Count, config.level3Count]
  const shortLevels = LEVELS.filter((level, i) => savedCounts[i] > available[i])

  function setField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }))
    setSaved(false)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    setSaved(false)
    setSaving(true)
    try {
      const response = await client.put(`/courses/${courseId}/exams/${examType}/config`, {
        level1Count: Number(form.level1Count) || 0,
        level2Count: Number(form.level2Count) || 0,
        level3Count: Number(form.level3Count) || 0,
        durationMinutes: Number(form.durationMinutes) || 0,
        minProgressPercent: Number(form.minProgressPercent) || 0,
        open: form.open,
      })
      setConfig(response.data)
      setForm(toForm(response.data))
      setSaved(true)
    } catch (err) {
      // 400 kem danh sach "Muc do 3: can 10 cau nhung ngan hang chi co 4 cau"
      setError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className={cardClass} onSubmit={handleSubmit}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{title}</h2>
        {/* Trang thai theo ban DA LUU, khong theo checkbox dang tick do */}
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${config.open
            ? 'bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200'
            : 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200'}`}
        >
          {config.open ? 'Đang mở' : 'Đang đóng'}
        </span>
      </div>

      {shortLevels.length > 0 && (
        <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200" role="alert">
          Ngân hàng không còn đủ câu mức {shortLevels.map((level) => level.label).join(', ')} so với cấu hình đã lưu.
          Học viên sẽ không bắt đầu được bài thi; hãy giảm số câu hoặc nhập thêm câu hỏi.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {LEVELS.map((level, i) => (
          <label key={level.key} className="block text-sm font-medium">
            {level.label}
            <input
              className={inputClass}
              type="number"
              min="0"
              max={available[i]}
              value={form[`level${level.key}Count`]}
              onChange={(event) => setField(`level${level.key}Count`, event.target.value)}
            />
            <span className={`mt-1 block text-xs font-normal ${mutedTextClass}`}>Ngân hàng có {available[i]} câu</span>
          </label>
        ))}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <label className="block text-sm font-medium">
          Thời gian làm bài (phút)
          <input
            className={inputClass}
            type="number"
            min="1"
            max="300"
            required
            value={form.durationMinutes}
            onChange={(event) => setField('durationMinutes', event.target.value)}
          />
        </label>
        <label className="block text-sm font-medium">
          Tiến độ học tối thiểu (%)
          <input
            className={inputClass}
            type="number"
            min="0"
            max="100"
            required
            value={form.minProgressPercent}
            onChange={(event) => setField('minProgressPercent', event.target.value)}
          />
          <span className={`mt-1 block text-xs font-normal ${mutedTextClass}`}>0 = không yêu cầu</span>
        </label>
        <div className="flex items-end">
          <label className="flex cursor-pointer items-center gap-2 pb-2.5 text-sm">
            <input type="checkbox" checked={form.open} onChange={(event) => setField('open', event.target.checked)} />
            Mở đề cho học viên làm bài
          </label>
        </div>
      </div>

      <p className={`mt-4 text-sm ${mutedTextClass}`}>Tổng: {total} câu, mỗi học viên nhận một đề ngẫu nhiên.</p>

      <div className="mt-4">
        <ErrorAlert error={error} fallback="Không lưu được cấu hình đề" />
        <div className="flex items-center gap-3">
          <button className={primaryButtonClass} type="submit" disabled={saving || total === 0}>
            {saving ? 'Đang lưu...' : 'Lưu cấu hình'}
          </button>
          {saved && <span className="text-sm text-teal-700 dark:text-teal-400" role="status">Đã lưu</span>}
        </div>
      </div>
    </form>
  )
}

export default ExamConfigForm
