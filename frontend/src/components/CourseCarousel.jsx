import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon'

// Hang khoa hoc truot ngang (H2), khong dung thu vien:
// - CSS scroll-snap: cuon / vuot dung lai DUNG mep 1 the (khong dung lung chung giua 2 the)
// - Nut ‹ › cuon dung 1 khung nhin; tu an khi da toi dau / cuoi
// - An thanh cuon (lop no-scrollbar trong index.css); van cuon duoc bang chuot, ban phim, vuot
// children: cac the khoa hoc. Moi the boc trong 1 o rong co dinh theo co man hinh
function CourseCarousel({ title, viewAllTo, children }) {
  const trackRef = useRef(null)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)

  // Con cho de cuon tiep ve moi phia khong? (tru 1px: lam tron so le cua trinh duyet)
  const update = useCallback(() => {
    const track = trackRef.current
    if (!track) {
      return
    }
    setCanPrev(track.scrollLeft > 1)
    setCanNext(track.scrollLeft + track.clientWidth < track.scrollWidth - 1)
  }, [])

  useEffect(() => {
    const track = trackRef.current
    update()
    // Doi kich thuoc cua so / so the thay doi -> tinh lai nut
    const observer = new ResizeObserver(update)
    observer.observe(track)
    return () => observer.disconnect()
  }, [update, children])

  function scrollByPage(direction) {
    const track = trackRef.current
    // Cuon 1 khung tru 1 chut: the dang lo mot nua o mep van con thay sau khi cuon
    track.scrollBy({ left: direction * track.clientWidth * 0.9, behavior: 'smooth' })
  }

  const arrowClass = `absolute top-[30%] z-10 flex size-10 cursor-pointer items-center justify-center rounded-full border
    border-slate-200 bg-white text-slate-700 shadow-md transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800
    dark:text-slate-100 dark:hover:bg-slate-700`

  return (
    <section className="mb-10" aria-label={title}>
      <div className="mb-4 flex items-end justify-between gap-4">
        <h2 className="text-2xl font-bold">{title}</h2>
        {viewAllTo && (
          <Link className="shrink-0 text-sm font-semibold text-brand-700 hover:underline dark:text-brand-400" to={viewAllTo}>
            Xem tất cả <Icon name="chevron-right" className="text-xs" />
          </Link>
        )}
      </div>
      <div className="relative">
        {canPrev && (
          <button type="button" className={`${arrowClass} -left-5`} onClick={() => scrollByPage(-1)} aria-label="Cuộn sang trái">
            <Icon name="chevron-left" />
          </button>
        )}
        <div
          ref={trackRef}
          onScroll={update}
          className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-2"
        >
          {/* Moi o: 4 the / hang o man hinh lon, 3 o vua, ~1.3 the o nho (lo mot phan the sau -> biet truot duoc).
              O la flex + [&>*]:flex-1: the ben trong cao bang o -> moi the trong hang cao deu nhau */}
          {[].concat(children).map((child) => (
            <div key={child.key} className="flex w-[75%] shrink-0 snap-start sm:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-3rem)/4)] [&>*]:flex-1">
              {child}
            </div>
          ))}
        </div>
        {canNext && (
          <button type="button" className={`${arrowClass} -right-5`} onClick={() => scrollByPage(1)} aria-label="Cuộn sang phải">
            <Icon name="chevron-right" />
          </button>
        )}
      </div>
    </section>
  )
}

export default CourseCarousel
