import { useState } from 'react'
import { inputClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import { toLocalInputValue } from '../utils/format'
import ErrorAlert from './ErrorAlert'

// Mac dinh: dau gio tiep theo, 60 phut
function defaultValues() {
  const next = new Date()
  next.setHours(next.getHours() + 1, 0, 0, 0)
  return { title: '', scheduledAt: toLocalInputValue(next.toISOString()), durationMinutes: '60' }
}

// Form dung chung cho tao moi va sua buoi hoc. onSubmit(payload) tra Promise; loi thi hien tai form
function LiveSessionForm({ initial, submitLabel, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => initial
    ? { title: initial.title, scheduledAt: toLocalInputValue(initial.scheduledAt), durationMinutes: String(initial.durationMinutes) }
    : defaultValues())
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  function setField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    setSaving(true)
    try {
      await onSubmit({
        title: form.title.trim(),
        // "2026-11-25T20:00" khong co mui gio -> new Date hieu la GIO DIA PHUONG -> doi sang UTC gui backend
        scheduledAt: new Date(form.scheduledAt).toISOString(),
        durationMinutes: Number(form.durationMinutes) || 0,
      })
    } catch (err) {
      setError(err)
      setSaving(false) // chi tat khi loi: thanh cong thi form dong lai (component bi go)
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <label className="block text-sm font-medium">
        Tiêu đề buổi học
        <input className={inputClass} required maxLength={200} value={form.title}
          onChange={(event) => setField('title', event.target.value)} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Bắt đầu lúc
          <input className={inputClass} type="datetime-local" required value={form.scheduledAt}
            onChange={(event) => setField('scheduledAt', event.target.value)} />
        </label>
        <label className="block text-sm font-medium">
          Thời lượng (phút)
          <input className={inputClass} type="number" min="15" max="480" required value={form.durationMinutes}
            onChange={(event) => setField('durationMinutes', event.target.value)} />
        </label>
      </div>
      <ErrorAlert error={error} fallback="Không lưu được buổi học" />
      <div className="flex gap-3">
        <button className={primaryButtonClass} type="submit" disabled={saving}>
          {saving ? 'Đang lưu...' : submitLabel}
        </button>
        <button className={secondaryButtonClass} type="button" onClick={onCancel}>Hủy</button>
      </div>
    </form>
  )
}

export default LiveSessionForm
