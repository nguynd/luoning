import eelUrl from '../assets/mascot/eel.svg'

// Linh vat Luoning: con luon doi mu tot nghiep ("Luoning" doc la "luon-ninh", choi chu tu "Learning").
// Hinh tao bang AI (xem docs/REPORT_NOTES.md), chuyen sang vector SVG; da cat khung sat hinh + lam tron toa do.
// Ban goc truoc khi toi uu: assets/mascot/eel.source.svg.
// Dung the <img>: Vite dong goi file va tu them ma bam vao ten (cache lau, doi hinh thi ten doi theo).
// Mau co dinh theo nhan dien thuong hieu, nhin ro tren ca nen sang lan toi.
// Hinh dung (cao hon rong) -> dat CHIEU CAO bang className (vd "h-10 w-auto"), chieu rong tu theo ti le.
// label: linh vat mang y nghia rieng (vd trang 404) -> trinh doc man hinh doc; khong co -> trang tri (alt rong)
function EelMascot({ className = 'h-10 w-auto', label }) {
  return <img src={eelUrl} alt={label ?? ''} className={className} draggable="false" />
}

export default EelMascot
