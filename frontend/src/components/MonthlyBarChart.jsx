import { useState } from 'react'
import { cardClass, mutedTextClass } from '../styles'

// "2026-12" -> { short: "T12", long: "Tháng 12/2026" }
function monthLabel(month) {
  const [year, number] = month.split('-')
  return { short: `T${Number(number)}`, long: `Tháng ${Number(number)}/${year}`, year }
}

// Moc truc doc "tron": buoc = 1 / 2 / 2,5 / 5 x 10^n sao cho ~4 khoang.
// integer: dem nguoi / luot -> khong co buoc 2,5. max = 0 -> dung emptyTop cho truc khoi trong
function niceTicks(max, { integer, emptyTop }) {
  const target = max > 0 ? max : emptyTop
  const rough = target / 4
  const power = 10 ** Math.floor(Math.log10(rough))
  const multipliers = integer ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10]
  const step = Math.max(integer ? 1 : 0, multipliers.map((m) => m * power).find((s) => s >= rough))
  const top = Math.ceil(target / step) * step
  const ticks = []
  for (let value = 0; value <= top + step / 2; value += step) {
    ticks.push(value)
  }
  return ticks
}

// Bieu do cot 12 thang dung chung cho dashboard giang vien (doanh thu) va admin (luot dang ky).
// HTML/CSS thuan (grid 12 cot), khong thu vien bieu do. Mot chuoi so lieu -> khong can chu thich mau;
// chi ghi so tren cot cao nhat, cot khac xem bang tooltip hoac "Xem dang bang".
// - monthly: [{ month: "2026-12", ... }]; getValue(m): chieu cao cot
// - formatValue: so day du (tooltip, bang); formatTick: so gon tren truc doc
// - detail(m): dong phu trong tooltip (tuy chon); columns: cac cot cua bang [{ header, render(m) }]
function MonthlyBarChart({ title, subtitle, ariaLabel, monthly, getValue, formatValue, formatTick = formatValue,
  detail, columns, integer = false, emptyTop = 4 }) {
  const [active, setActive] = useState(null) // index cot dang re chuot / focus
  const [showTable, setShowTable] = useState(false)
  const values = monthly.map(getValue)
  const ticks = niceTicks(Math.max(...values), { integer, emptyTop })
  const top = ticks[ticks.length - 1]
  const total = values.reduce((sum, value) => sum + value, 0)
  const peakIndex = total > 0 ? values.reduce((best, value, i) => (value > values[best] ? i : best), 0) : -1

  return (
    <section className={`mb-6 ${cardClass}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{title}</h2>
          {subtitle && <p className={`text-sm ${mutedTextClass}`}>{subtitle}</p>}
        </div>
        <button className="cursor-pointer text-sm font-semibold text-brand-700 hover:underline dark:text-brand-400"
          type="button" onClick={() => setShowTable((value) => !value)}>
          {showTable ? 'Xem biểu đồ' : 'Xem dạng bảng'}
        </button>
      </div>

      {showTable ? (
        // Ban bang cua bieu do: doc duoc bang trinh doc man hinh, in an, hoac khi can so chinh xac
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className={`border-b border-slate-200 text-left dark:border-slate-700 ${mutedTextClass}`}>
                <th className="py-2 pr-4 font-medium">Tháng</th>
                {columns.map((column) => <th key={column.header} className="py-2 pl-4 text-right font-medium">{column.header}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {[...monthly].reverse().map((m) => (
                <tr key={m.month}>
                  <td className="py-2 pr-4">{monthLabel(m.month).long}</td>
                  {columns.map((column) => <td key={column.header} className="py-2 pl-4 text-right tabular-nums">{column.render(m)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="flex gap-2 pt-3">
          {/* Truc doc: cung chieu cao vung ve (h-56), moc tu tren xuong */}
          <div className={`relative h-56 w-12 shrink-0 text-right text-xs tabular-nums ${mutedTextClass}`} aria-hidden="true">
            {ticks.map((tick) => (
              <span key={tick} className="absolute right-0 -translate-y-1/2" style={{ bottom: `${(tick / top) * 100}%` }}>
                {formatTick(tick)}
              </span>
            ))}
          </div>

          <div className="min-w-0 flex-1">
            <div className="relative h-56" role="list" aria-label={ariaLabel}>
              {/* Duong luoi: net manh 1px, mau nhat, nam DUOI cot */}
              {ticks.map((tick) => (
                <div key={tick} aria-hidden="true"
                  className={`absolute inset-x-0 border-t ${tick === 0 ? 'border-slate-300 dark:border-slate-600' : 'border-slate-100 dark:border-slate-700/60'}`}
                  style={{ bottom: `${(tick / top) * 100}%` }} />
              ))}

              <div className="absolute inset-0 grid grid-cols-12">
                {monthly.map((m, index) => {
                  const label = monthLabel(m.month)
                  const height = (values[index] / top) * 100
                  const dimmed = active !== null && active !== index
                  const extra = detail?.(m)
                  return (
                    // Ca DAI cot la vung re chuot (lon hon cot that) -> de tro trung ca thang so lieu nho
                    <div key={m.month} role="listitem" tabIndex={0}
                      aria-label={`${label.long}: ${formatValue(values[index])}${extra ? `, ${extra}` : ''}`}
                      className="group relative flex h-full cursor-default items-end justify-center rounded-sm px-px outline-none focus-visible:bg-slate-100 dark:focus-visible:bg-slate-700/50"
                      onMouseEnter={() => setActive(index)} onMouseLeave={() => setActive(null)}
                      onFocus={() => setActive(index)} onBlur={() => setActive(null)}>
                      {index === peakIndex && active === null && (
                        <span className="absolute -translate-y-1 text-xs font-semibold whitespace-nowrap" style={{ bottom: `${height}%` }}>
                          {formatTick(values[index])}
                        </span>
                      )}
                      {/* Cot: toi da 24px, bo tron 4px dau tren, vuong o day; mau teal-600 (da chay kiem tra mau ca 2 che do) */}
                      <div className={`w-full max-w-6 rounded-t bg-teal-600 transition-opacity ${dimmed ? 'opacity-40' : ''}`}
                        style={{ height: `${height}%` }} />
                      {active === index && (
                        <div role="tooltip"
                          className={`pointer-events-none absolute top-0 z-10 w-max rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-lg dark:border-slate-700 dark:bg-slate-900 ${index >= 9 ? 'right-1/2' : 'left-1/2'}`}>
                          <p className="font-semibold">{label.long}</p>
                          <p className="tabular-nums">{formatValue(values[index])}</p>
                          {extra && <p className={`text-xs ${mutedTextClass}`}>{extra}</p>}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Truc ngang: ten thang, ghi them nam o thang dau tien va thang 1 */}
            <div className={`mt-2 grid grid-cols-12 text-center text-xs ${mutedTextClass}`} aria-hidden="true">
              {monthly.map((m, index) => {
                const label = monthLabel(m.month)
                return (
                  // Man hinh hep: 12 nhan khong du cho -> chi hien T1, T3, T5... (thang con lai xem tooltip / bang)
                  <span key={m.month}
                    className={`${active === index ? 'font-semibold text-slate-900 dark:text-slate-100' : ''} ${index % 2 === 1 ? 'max-sm:invisible' : ''}`}>
                    {label.short}
                    {(index === 0 || label.short === 'T1') && <span className="block">{label.year}</span>}
                  </span>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default MonthlyBarChart
