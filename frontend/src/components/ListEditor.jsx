import { inputClass, mutedTextClass, secondaryButtonClass } from '../styles'

// Khop gioi han cua CourseRequest o backend: toi da 20 muc, moi muc 200 ky tu
const MAX_ITEMS = 20
const rowInputClass = inputClass.replace('mt-1.5 ', '')

// Sua 1 danh sach chuoi ("Ban se hoc duoc", "Yeu cau", "Danh cho ai").
// Component "controlled": khong giu state rieng, moi thay doi bao len cha qua onChange(mangMoi).
// Muc rong khong can xoa tay: backend (joinLines) tu bo muc rong khi luu
function ListEditor({ label, hint, items, onChange, placeholder }) {
  function updateItem(index, value) {
    onChange(items.map((item, i) => (i === index ? value : item)))
  }

  function removeItem(index) {
    onChange(items.filter((_, i) => i !== index))
  }

  return (
    <fieldset className="mb-6">
      <legend className="text-sm font-semibold">{label}</legend>
      {hint && <p className={`mb-2 text-sm ${mutedTextClass}`}>{hint}</p>}

      <ul className="space-y-2">
        {items.map((item, index) => (
          // key = index: chap nhan duoc vi o nhap KHONG co state rieng (gia tri lay tu props).
          // Xoa muc giua danh sach -> React dung lai o nhap theo vi tri, gia tri van dung
          <li key={index} className="flex gap-2">
            <input
              className={rowInputClass}
              value={item}
              onChange={(event) => updateItem(index, event.target.value)}
              maxLength={200}
              placeholder={placeholder}
              aria-label={`${label} - mục ${index + 1}`}
            />
            <button
              className={secondaryButtonClass}
              type="button"
              onClick={() => removeItem(index)}
              aria-label={`Xóa mục ${index + 1}`}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>

      <button
        className={`mt-2 text-sm ${secondaryButtonClass}`}
        type="button"
        disabled={items.length >= MAX_ITEMS}
        onClick={() => onChange([...items, ''])}
      >
        + Thêm mục {items.length >= MAX_ITEMS && `(tối đa ${MAX_ITEMS})`}
      </button>
    </fieldset>
  )
}

export default ListEditor
