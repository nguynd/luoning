import { useEffect, useRef, useState } from 'react'
import client from '../api/client'
import { inputClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import ErrorAlert from './ErrorAlert'
import Icon from './Icon'

const LETTERS = 'ABCDEF'
const MIN_OPTIONS = 2
const MAX_OPTIONS = 6

// Hop thoai sua 1 cau trong ngan hang. Cha mount khi bam "Sua" (key = id cau) va go khi dong ->
// moi lan mo la state moi, khong can reset tay. Ma cau chi hien, khong sua (import xlsx dung ma de nhan cau cu)
function QuestionEditDialog({ courseId, question, onSaved, onClose }) {
  const dialogRef = useRef(null)
  const [content, setContent] = useState(question.content)
  const [options, setOptions] = useState(question.options)
  const [multipleChoice, setMultipleChoice] = useState(question.multipleChoice)
  // Dap an dung luu theo VI TRI (0 = A): xoa 1 dap an thi cac chu cai phia sau tu lui lai
  const [correct, setCorrect] = useState(() => [...question.correctAnswers].map((letter) => LETTERS.indexOf(letter)))
  const [difficulty, setDifficulty] = useState(question.difficulty)
  const [examType, setExamType] = useState(question.examType)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  // Mount -> mo ngay dang modal (khoa nen, Esc dong, focus nam trong hop).
  // showModal() dua focus vao nut X (phan tu bam duoc dau tien) -> chuyen sang o noi dung cho sua luon
  useEffect(() => {
    dialogRef.current?.showModal()
    dialogRef.current?.querySelector('textarea')?.focus()
  }, [])

  function updateOption(index, value) {
    setOptions(options.map((option, i) => (i === index ? value : option)))
  }

  function removeOption(index) {
    setOptions(options.filter((_, i) => i !== index))
    // Bo dap an dung o vi tri bi xoa, cac vi tri sau lui 1 (C thanh B...)
    setCorrect(correct.filter((i) => i !== index).map((i) => (i > index ? i - 1 : i)))
  }

  function toggleCorrect(index) {
    if (!multipleChoice) {
      setCorrect([index]) // mot dap an: chon cai moi thay cai cu (nhu radio)
    } else {
      setCorrect(correct.includes(index) ? correct.filter((i) => i !== index) : [...correct, index])
    }
  }

  function changeMultiple(checked) {
    setMultipleChoice(checked)
    if (!checked && correct.length > 1) {
      setCorrect([Math.min(...correct)]) // chuyen ve mot dap an: giu dap an dung dau tien
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (correct.length === 0) {
      setError('Hãy chọn ít nhất 1 đáp án đúng.')
      return
    }
    setError(null)
    setSaving(true)
    try {
      const response = await client.put(`/courses/${courseId}/questions/${question.id}`, {
        content,
        options,
        multipleChoice,
        correctAnswers: [...correct].sort((a, b) => a - b).map((i) => LETTERS[i]).join(''),
        difficulty: Number(difficulty),
        examType,
      })
      onSaved(response.data)
      dialogRef.current?.close()
    } catch (err) {
      setError(err)
      setSaving(false)
    }
  }

  return (
    <dialog ref={dialogRef} aria-labelledby="question-edit-title" onClose={onClose}
      className="m-auto w-full max-w-2xl rounded-lg border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-900/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
      <form className="p-6" onSubmit={handleSubmit}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 id="question-edit-title" className="text-xl font-semibold">
            Sửa câu hỏi <span className={`font-normal ${mutedTextClass}`}>{question.code}</span>
          </h2>
          <button aria-label="Đóng" className="cursor-pointer rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-700" type="button"
            onClick={() => dialogRef.current?.close()}>
            <Icon name="close" />
          </button>
        </div>

        <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          Thay đổi chỉ áp dụng cho các bài thi tạo sau khi lưu. Bài học viên đã nộp giữ nguyên câu hỏi và điểm cũ.
        </p>

        <ErrorAlert error={error} fallback="Không lưu được câu hỏi" />

        <label className="mb-4 block text-sm font-semibold">
          Nội dung câu hỏi
          <textarea className={inputClass} rows={3} value={content} maxLength={2000} required
            onChange={(event) => setContent(event.target.value)} />
        </label>

        <fieldset className="mb-4">
          <legend className="text-sm font-semibold">Đáp án</legend>
          <p className={`mb-2 text-sm ${mutedTextClass}`}>
            Đánh dấu ô bên trái cho {multipleChoice ? 'các đáp án đúng' : 'đáp án đúng'}.
          </p>
          <label className="mb-3 flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-teal-700" checked={multipleChoice}
              onChange={(event) => changeMultiple(event.target.checked)} />
            Cho chọn nhiều đáp án
          </label>
          <ul className="space-y-2">
            {options.map((option, index) => (
              <li key={index} className="flex items-center gap-2">
                {/* radio khi 1 dap an, checkbox khi nhieu dap an: dung y nghia, trinh doc man hinh doc dung */}
                <input type={multipleChoice ? 'checkbox' : 'radio'} name="correct" className="size-4 shrink-0 accent-teal-700"
                  checked={correct.includes(index)} onChange={() => toggleCorrect(index)}
                  aria-label={`${LETTERS[index]} là đáp án đúng`} />
                <span className="w-5 shrink-0 font-semibold">{LETTERS[index]}.</span>
                <input className={`${inputClass} mt-0!`} value={option} maxLength={1000} required
                  onChange={(event) => updateOption(index, event.target.value)} aria-label={`Đáp án ${LETTERS[index]}`} />
                <button className={secondaryButtonClass} type="button" disabled={options.length <= MIN_OPTIONS}
                  onClick={() => removeOption(index)} aria-label={`Xóa đáp án ${LETTERS[index]}`}>
                  ✕
                </button>
              </li>
            ))}
          </ul>
          <button className={`mt-2 text-sm ${secondaryButtonClass}`} type="button" disabled={options.length >= MAX_OPTIONS}
            onClick={() => setOptions([...options, ''])}>
            + Thêm đáp án {options.length >= MAX_OPTIONS && `(tối đa ${MAX_OPTIONS})`}
          </button>
        </fieldset>

        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Mức độ
            <select className={inputClass} value={difficulty} onChange={(event) => setDifficulty(event.target.value)}>
              <option value={1}>Dễ</option>
              <option value={2}>Trung bình</option>
              <option value={3}>Khó</option>
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Dùng cho đề
            <select className={inputClass} value={examType} onChange={(event) => setExamType(event.target.value)}>
              <option value="MIDTERM">Giữa kỳ</option>
              <option value="FINAL">Cuối kỳ</option>
              <option value="BOTH">Cả hai</option>
            </select>
          </label>
        </div>

        <div className="flex justify-end gap-2">
          <button className={secondaryButtonClass} type="button" onClick={() => dialogRef.current?.close()}>Hủy</button>
          <button className={primaryButtonClass} type="submit" disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu câu hỏi'}</button>
        </div>
      </form>
    </dialog>
  )
}

export default QuestionEditDialog
