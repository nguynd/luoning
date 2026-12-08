// Bo icon dung chung cua ung dung: Font Awesome Free, kieu Solid (giay phep icon CC BY 4.0 -> ghi nguon
// trong bao cao, xem docs/REPORT_NOTES.md). Ca app CHI dung <Icon name="..."> -> doi sang bo khac sau nay
// chi sua file nay.
// Import TUNG icon theo ten (khong import ca goi): cong cu build chi dong goi dung nhung icon nay.
// Tu ve <svg> tu du lieu icon thay vi dung thu vien loi @fortawesome/fontawesome-svg-core + react-fontawesome:
// thu vien loi lo ca xoay/chong icon/chen CSS... ma app khong dung -> nang them ~100 kB.
import {
  faArrowDown,
  faArrowUp,
  faArrowUpRightFromSquare,
  faAward,
  faBars,
  faBell,
  faBookOpen,
  faBrain,
  faBullhorn,
  faCalendarDays,
  faCheck,
  faChevronDown,
  faChevronLeft,
  faChevronRight,
  faCircleCheck,
  faCircleExclamation,
  faCircleInfo,
  faCircleQuestion,
  faCirclePlay,
  faCircleXmark,
  faClipboardList,
  faClock,
  faClone,
  faCloud,
  faCode,
  faCompress,
  faCreditCard,
  faDatabase,
  faDesktop,
  faDownload,
  faExpand,
  faEye,
  faFileLines,
  faGear,
  faGlobe,
  faGraduationCap,
  faImage,
  faLayerGroup,
  faLightbulb,
  faLock,
  faMagnifyingGlass,
  faMessage,
  faMicrophone,
  faMicrophoneSlash,
  faMobileScreenButton,
  faMoon,
  faPalette,
  faPen,
  faPhoneSlash,
  faPlus,
  faReceipt,
  faRightLeft,
  faRightFromBracket,
  faRightToBracket,
  faRotateRight,
  faShieldHalved,
  faStar,
  faSun,
  faTrashCan,
  faTriangleExclamation,
  faUpload,
  faUser,
  faUsers,
  faVideo,
  faVideoSlash,
  faXmark,
} from '@fortawesome/free-solid-svg-icons'

// Ten noi bo (theo y nghia) -> icon Font Awesome
const ICONS = {
  // Giao dien chung
  sun: faSun,
  moon: faMoon,
  search: faMagnifyingGlass,
  menu: faBars,
  close: faXmark,
  check: faCheck,
  'chevron-down': faChevronDown,
  'chevron-left': faChevronLeft,
  'chevron-right': faChevronRight,
  plus: faPlus,
  edit: faPen,
  trash: faTrashCan,
  upload: faUpload,
  download: faDownload,
  eye: faEye,
  'external-link': faArrowUpRightFromSquare,
  info: faCircleInfo,
  warning: faTriangleExclamation,
  error: faCircleExclamation,
  success: faCircleCheck,
  failed: faCircleXmark,
  refresh: faRotateRight,
  // Tai khoan
  user: faUser,
  users: faUsers,
  // Chuong thong bao (N2) + icon theo loai thong bao
  bell: faBell,
  bullhorn: faBullhorn,
  'circle-question': faCircleQuestion,
  'log-in': faRightToBracket,
  'log-out': faRightFromBracket,
  // Khoa hoc, bai hoc
  book: faBookOpen,
  'graduation-cap': faGraduationCap,
  'play-circle': faCirclePlay,
  clock: faClock,
  star: faStar,
  lock: faLock,
  'file-text': faFileLines,
  image: faImage,
  'arrow-up': faArrowUp,
  'arrow-down': faArrowDown,
  // Bai thi
  clipboard: faClipboardList,
  award: faAward,
  // Lop truc tuyen
  video: faVideo,
  'video-off': faVideoSlash,
  mic: faMicrophone,
  'mic-off': faMicrophoneSlash,
  monitor: faDesktop,
  message: faMessage,
  // Che do xem lop truc tuyen (giong YouTube)
  expand: faExpand,
  compress: faCompress,
  pip: faClone,
  'end-call': faPhoneSlash,
  flip: faRightLeft,
  calendar: faCalendarDays,
  // Linh vuc khoa hoc (utils/categories.js)
  code: faCode,
  globe: faGlobe,
  mobile: faMobileScreenButton,
  brain: faBrain,
  database: faDatabase,
  cloud: faCloud,
  palette: faPalette,
  lightbulb: faLightbulb,
  layers: faLayerGroup,
  // Thanh toan, quan tri
  'credit-card': faCreditCard,
  receipt: faReceipt,
  'shield-check': faShieldHalved,
  settings: faGear,
}

// <Icon name="clock" /> -> SVG cao bang co chu xung quanh (1em), mau theo mau chu (fill = currentColor).
// label: icon mang Y NGHIA rieng (vd nut chi co icon) -> trinh doc man hinh doc label.
// Khong co label -> icon trang tri, an khoi trinh doc man hinh (chu canh do da noi roi)
function Icon({ name, label, className = '' }) {
  const definition = ICONS[name]
  if (!definition) {
    // Go sai ten -> bao ngay khi dev, khong lang le hien o trong
    console.warn(`Icon "${name}" khong co trong bo icon (components/Icon.jsx)`)
    return null
  }
  // Du lieu 1 icon Font Awesome: [rong, cao, ten phu, ma unicode, duong ve SVG]
  const [width, height, , , path] = definition.icon
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      // Cao 1em, rong theo ti le icon; ha 0.125em de nam thang hang voi chu (giong Font Awesome)
      style={{ height: '1em', width: `${width / height}em`, verticalAlign: '-0.125em' }}
      className={`inline-block shrink-0 overflow-visible ${className}`}
      fill="currentColor"
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
      focusable="false"
    >
      {/* Kieu Solid: path la 1 chuoi. (Duotone co 2 path - khong dung trong ban Free) */}
      <path d={Array.isArray(path) ? path.join(' ') : path} />
    </svg>
  )
}

export default Icon
