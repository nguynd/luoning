import { useState } from 'react'
import client from '../api/client'
import { cardClass, inputClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import ErrorAlert from './ErrorAlert'
import Icon from './Icon'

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

  const dirty = JSON.stringify(form) !== JSON.stringify(toForm(config))

  return (
    <form className={`${cardClass} flex flex-col`} onSubmit={handleSubmit}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
            <Icon name={examType === 'FINAL' ? 'award' : 'clipboard'} />
          </span>
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            {/* Trang thai theo ban DA LUU, khong theo cong tac dang gat do */}
            <p className={`text-sm ${config.open ? 'text-teal-700 dark:text-teal-400' : mutedTextClass}`}>
              {config.open ? '● Đang mở cho học viên' : '○ Đang đóng'}
            </p>
          </div>
        </div>
        {/* Cong tac bat/tat (role="switch"): ro nghia "mo / dong" hon o checkbox */}
        <button type="button" role="switch" aria-checked={form.open} aria-label="Mở đề cho học viên làm bài"
          title={form.open ? 'Bấm để đóng đề' : 'Bấm để mở đề'}
          onClick={() => setField('open', !form.open)}
          className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${form.open ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-600'}`}>
          <span className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform ${form.open ? 'translate-x-5' : ''}`} />
        </button>
      </div>

      {shortLevels.length > 0 && (
        <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200" role="alert">
          Ngân hàng không còn đủ câu mức {shortLevels.map((level) => level.label).join(', ')} so với cấu hình đã lưu.
          Học viên sẽ không bắt đầu được bài thi; hãy giảm số câu hoặc nhập thêm câu hỏi.
        </p>
      )}

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Số câu theo mức độ</legend>
        <ul className="divide-y divide-slate-100 rounded-md border border-slate-200 dark:divide-slate-700 dark:border-slate-700">
          {LEVELS.map((level, i) => {
            const value = Number(form[`level${level.key}Count`]) || 0
            const over = value > available[i]
            return (
              <li key={level.key} className="flex items-center gap-3 px-3 py-2">
                <label htmlFor={`${examType}-level${level.key}`} className="flex-1 text-sm">{level.label}</label>
                <input
                  id={`${examType}-level${level.key}`}
                  className={`${inputClass} mt-0! w-20! py-1.5! text-right ${over ? 'border-red-400!' : ''}`}
                  type="number"
                  min="0"
                  max={available[i]}
                  value={form[`level${level.key}Count`]}
                  onChange={(event) => setField(`level${level.key}Count`, event.target.value)}
                />
                {/* Man hinh hep chi hien "/ 4": chu dai lam form tran ngang */}
                <span className={`whitespace-nowrap text-xs sm:w-36 ${over ? 'text-red-700 dark:text-red-300' : mutedTextClass}`}>
                  / {available[i]}<span className="max-sm:hidden"> câu trong ngân hàng</span>
                </span>
              </li>
            )
          })}
        </ul>
      </fieldset>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold">
          Thời gian làm bài (phút)
          <input className={inputClass} type="number" min="1" max="300" required
            value={form.durationMinutes} onChange={(event) => setField('durationMinutes', event.target.value)} />
        </label>
        <label className="block text-sm font-semibold">
          Tiến độ học tối thiểu (%)
          <input className={inputClass} type="number" min="0" max="100" required
            value={form.minProgressPercent} onChange={(event) => setField('minProgressPercent', event.target.value)} />
          <span className={`mt-1 block text-xs font-normal ${mutedTextClass}`}>0 = không yêu cầu</span>
        </label>
      </div>

      {/* Tom tat 1 dong: giang vien doc la biet hoc vien se gap de the nao */}
      <p className="mt-4 rounded-md bg-slate-50 px-3 py-2 text-sm dark:bg-slate-900/40">
        Mỗi lượt thi: <strong>{total} câu</strong> ngẫu nhiên trong <strong>{Number(form.durationMinutes) || 0} phút</strong>
        {Number(form.minProgressPercent) > 0 && <>, cần học xong <strong>{form.minProgressPercent}%</strong> khóa</>}.
      </p>

      <div className="mt-auto pt-4">
        <ErrorAlert error={error} fallback="Không lưu được cấu hình đề" />
        <div className="flex items-center gap-3">
          <button className={primaryButtonClass} type="submit" disabled={saving || total === 0 || !dirty}>
            {saving ? 'Đang lưu...' : 'Lưu cấu hình'}
          </button>
          {dirty && !saving && (
            <button className={secondaryButtonClass} type="button" onClick={() => setForm(toForm(config))}>Hoàn tác</button>
          )}
          {saved && !dirty && <span className="text-sm text-teal-700 dark:text-teal-400" role="status">Đã lưu ✓</span>}
        </div>
      </div>
    </form>
  )
}

export default ExamConfigForm
