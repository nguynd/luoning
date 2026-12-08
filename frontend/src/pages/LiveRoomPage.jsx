import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ConnectionState, DisconnectReason } from 'livekit-client'
import client from '../api/client'
import ErrorAlert from '../components/ErrorAlert'
import Icon from '../components/Icon'
import LiveChatPanel from '../components/LiveChatPanel'
import { useAuth } from '../context/AuthContext'
import { useLiveChat } from '../hooks/useLiveChat'
import { useLiveRoom } from '../hooks/useLiveRoom'
import Avatar from '../components/Avatar'
import { cardClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import { getErrorMessage, isNotFoundError } from '../utils/errors'
import { parseIdParam } from '../utils/slug'
import NotFoundPage from './NotFoundPage'
import { useConfirm, useToast } from '../context/DialogContext'

// Gan 1 track LiveKit vao the <video>/<audio>. track doi -> go khoi the cu, gan vao the moi
function TrackView({ track, mirror, main = false, className = 'h-full w-full object-contain' }) {
  const ref = useRef(null)
  useEffect(() => {
    const element = ref.current
    track.attach(element)
    return () => {
      track.detach(element)
    }
  }, [track])

  if (track.kind === 'audio') {
    return <audio ref={ref} />
  }
  // playsInline: iPhone khong tu bat toan man hinh. mirror: CHI camera cua giang vien (soi guong);
  // man hinh chia se khong bao gio lat, neu khong chu tren slide bi nguoc
  // data-main: video LON (man hinh chia se, hoac camera khi khong chia se) -> nut PiP lay dung the nay
  return <video ref={ref} data-main={main ? '' : undefined} className={`${className} ${mirror ? '-scale-x-100' : ''}`} playsInline muted />
}

const STUDENT_WARN_MS = 10 * 60 * 1000 // hoc vien: canh bao truoc 10 phut
const INSTRUCTOR_WARN_MS = 15 * 60 * 1000 // giang vien: som hon, kem nut gia han
const CLOCK_TICK_MS = 15 * 1000
const EXTEND_OPTIONS = [15, 30]
const MAX_DURATION_MINUTES = 480 // trung LiveSession.MAX_DURATION_MINUTES (backend van kiem tra lai)

// Canh bao truoc khi phong tu dong (backend dong buoi qua gio: bat dau + thoi luong + 30 phut du phong).
// Dong ho rieng trong component nho: chi component nay render lai moi 15 giay, khong phai ca trang.
// onExtend(minutes): chi giang vien co; tra Promise, loi thi nem ra
function AutoEndNotice({ autoEndAt, durationMinutes, onExtend }) {
  const [now, setNow] = useState(() => Date.now())
  const [extending, setExtending] = useState(false)
  const [error, setError] = useState(null)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), CLOCK_TICK_MS)
    return () => clearInterval(timer)
  }, [])

  if (!autoEndAt) {
    return null
  }
  const endAt = new Date(autoEndAt)
  const remaining = endAt.getTime() - now
  if (remaining > (onExtend ? INSTRUCTOR_WARN_MS : STUDENT_WARN_MS) || remaining <= 0) {
    return null
  }
  const minutes = Math.max(1, Math.ceil(remaining / 60000))
  const time = endAt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  // An lua chon lam tong thoi luong vuot toi da
  const options = EXTEND_OPTIONS.filter((option) => durationMinutes + option <= MAX_DURATION_MINUTES)

  async function handleExtend(option) {
    setExtending(true)
    setError(null)
    try {
      await onExtend(option) // thanh cong -> autoEndAt moi -> canh bao tu bien mat
    } catch (err) {
      setError(getErrorMessage(err, 'Không gia hạn được buổi học'))
    } finally {
      setExtending(false)
    }
  }

  return (
    <div className="mb-4 rounded-lg bg-amber-50 p-3 text-amber-800 dark:bg-amber-950 dark:text-amber-200" role="status">
      <p>⏰ Lớp học sẽ tự đóng lúc {time} (còn khoảng {minutes} phút).</p>
      {onExtend && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {options.length > 0 ? (
            <>
              <span className="text-sm">Cần thêm thời gian?</span>
              {options.map((option) => (
                <button key={option} className={`${secondaryButtonClass} text-sm`} type="button" disabled={extending}
                  onClick={() => handleExtend(option)}>
                  +{option} phút
                </button>
              ))}
            </>
          ) : (
            <span className="text-sm">Buổi học đã đạt thời lượng tối đa {MAX_DURATION_MINUTES / 60} giờ; hãy lên lịch buổi mới nếu cần.</span>
          )}
          {error && <span className="text-sm text-red-700 dark:text-red-300">{error}</span>}
        </div>
      )}
    </div>
  )
}

// Trinh duyet dien thoai khong co getDisplayMedia -> an nut chia se man hinh
const canShareScreen = typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getDisplayMedia)

// Ly do bi ngat -> cau thong bao cho nguoi dung
function endMessage(reason) {
  if (reason === DisconnectReason.ROOM_DELETED) {
    return 'Buổi học đã kết thúc.'
  }
  if (reason === DisconnectReason.DUPLICATE_IDENTITY) {
    return 'Bạn đã vào lớp ở một tab hoặc thiết bị khác, nên kết nối ở đây đã bị ngắt.'
  }
  return 'Mất kết nối tới lớp học.'
}

// Nho lua chon lat hinh cua giang vien giua cac buoi hoc. localStorage co the bi chan (tab an danh,
// trinh duyet chan cookie) -> try/catch, loi thi dung mac dinh
const MIRROR_KEY = 'live.mirrorSelf'
function loadMirror() {
  try {
    return localStorage.getItem(MIRROR_KEY) !== 'false' // mac dinh: lat (giong Zoom, Meet)
  } catch {
    return true
  }
}
function saveMirror(value) {
  try {
    localStorage.setItem(MIRROR_KEY, String(value))
  } catch {
    // bo qua: chi mat ghi nho, van lat duoc trong buoi nay
  }
}

// Phong hoc truc tuyen: giang vien phat camera + mic + chia se man hinh (L4), hoc vien xem, ca lop chat (L3)
const leaveButtonClass = 'flex shrink-0 cursor-pointer flex-col items-center gap-0.5 rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60'

// ===== Thanh cong cu phong hoc (kieu phong hop: icon tren, chu duoi) =====
// active: dang bat (to sang); off: thiet bi dang tat (icon gach cheo); badge: so tren goc (tin moi / so nguoi)
function ToolButton({ icon, label, onClick, active = false, off = false, disabled = false, badge = 0, neutralBadge = false, shortcut, title }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={active || undefined}
      title={title ?? (shortcut ? `${label} (${shortcut})` : label)}
      className={`relative flex w-20 shrink-0 cursor-pointer flex-col items-center gap-0.5 rounded-md py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-50 ${active
        ? 'bg-slate-800 text-brand-400'
        : 'text-slate-200 hover:bg-slate-800'}`}>
      <Icon name={icon} className={`text-lg ${off ? 'text-slate-400' : ''}`} />
      <span className="whitespace-nowrap">{label}</span>
      {badge > 0 && (
        <span className={`absolute top-0.5 right-4 min-w-4 rounded-full px-1 text-[10px] leading-4 font-semibold ${neutralBadge ? 'bg-slate-600 text-white' : 'bg-red-600 text-white'}`}>
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </button>
  )
}

// "12:05" / "1:02:09": buoi hoc da dien ra bao lau (tinh tu startedAt cua server, khong tu luc mo trang)
function ElapsedTime({ since }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const total = Math.max(0, Math.floor((now - new Date(since).getTime()) / 1000))
  const hours = Math.floor(total / 3600)
  const minutes = String(Math.floor((total % 3600) / 60)).padStart(hours > 0 ? 2 : 1, '0')
  const seconds = String(total % 60).padStart(2, '0')
  return <span className="tabular-nums" title="Thời gian buổi học đã diễn ra">{hours > 0 ? `${hours}:` : ''}{minutes}:{seconds}</span>
}

// Bang "Nguoi tham gia": giang vien tren cung, roi den hoc vien theo ten
function PeoplePanel({ participants, onClose }) {
  const sorted = [...participants].sort((a, b) => Number(b.instructor) - Number(a.instructor) || a.name.localeCompare(b.name, 'vi'))
  return (
    <section className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-800 py-2 pr-2 pl-4">
        <h2 className="font-semibold">Người tham gia ({participants.length})</h2>
        <button aria-label="Đóng" className="cursor-pointer rounded-md p-1.5 hover:bg-slate-800" type="button" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
        {sorted.map((person) => (
          <li key={person.id} className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-slate-800">
            <Avatar name={person.name} className="size-8 text-xs" />
            <span className="min-w-0 flex-1 truncate text-sm">{person.name}{person.self && <span className="text-slate-400"> (Bạn)</span>}</span>
            {person.instructor && <span className="rounded bg-teal-900 px-1.5 text-xs text-teal-200">Giảng viên</span>}
          </li>
        ))}
      </ul>
    </section>
  )
}

function LiveRoomPage() {
  const confirm = useConfirm()
  const toast = useToast()
  const { courseId: courseParam, sessionId: sessionParam } = useParams()
  const courseId = parseIdParam(courseParam)
  const sessionId = parseIdParam(sessionParam)
  const [tokenState, setTokenState] = useState({ key: null, token: null, error: null })
  const [attempt, setAttempt] = useState(0) // tang len -> xin token moi va vao lai phong
  const [ending, setEnding] = useState(false)
  // Chi doi hinh GIANG VIEN TU NHIN; hoc vien luon thay hinh that (khong lat)
  const [mirrorSelf, setMirrorSelf] = useState(loadMirror)
  const key = `${courseId}-${sessionId}-${attempt}`

  useEffect(() => {
    if (courseId === null || sessionId === null) {
      return
    }
    const requestKey = `${courseId}-${sessionId}-${attempt}`
    client.post(`/courses/${courseId}/live/sessions/${sessionId}/token`)
      .then((response) => setTokenState({ key: requestKey, token: response.data, error: null }))
      .catch((err) => setTokenState({ key: requestKey, token: null, error: err }))
  }, [courseId, sessionId, attempt])

  // Chi dua token cho hook khi token thuoc dung lan xin hien tai
  const tokenInfo = tokenState.key === key ? tokenState.token : null
  const { user } = useAuth()
  const chat = useLiveChat(courseId, sessionId)
  // Gio tu dong moi sau khi gia han (goi tin "session" hoac response cua chinh giang vien).
  // Gan voi token: vao lai lop -> token moi da co gio moi, bo ban cu
  const [timeUpdate, setTimeUpdate] = useState({ key: null, data: null })
  const sessionTime = timeUpdate.key === key && timeUpdate.data ? timeUpdate.data : tokenInfo
  const { receive: receiveChat } = chat
  const handlers = useMemo(() => ({
    onChat: receiveChat,
    onSession: (data) => setTimeUpdate({ key, data }),
  }), [receiveChat, key])
  const room = useLiveRoom(tokenInfo, handlers)
  const connected = room.status === ConnectionState.Connected
  const { loadHistory } = chat
  useEffect(() => {
    if (connected) {
      loadHistory() // ket noi lan dau va moi lan ket noi lai sau khi mat mang
    }
  }, [connected, loadHistory])

  // ===== Che do xem =====
  const stageRef = useRef(null) // ca phong (video + chat): toan man hinh CA khoi nay (khong chi the <video>) de giu chat, nut, camera goc
  const [fullscreen, setFullscreen] = useState(false)
  // So tin nhan luc bam an chat (null = dang hien) -> dem tin moi trong luc an, hien so do tren nut
  const [chatHiddenAt, setChatHiddenAt] = useState(null)
  const chatHidden = chatHiddenAt !== null
  // Bang ben phai la "Tro chuyen" HOAC "Nguoi tham gia" (mo cai nay dong cai kia, giong phong hop)
  const [peopleOpen, setPeopleOpen] = useState(false)
  const unread = chatHidden ? Math.max(0, chat.messages.length - chatHiddenAt) : 0

  // Thoat toan man hinh bang Esc / nut cua trinh duyet cung phai cap nhat state -> nghe su kien, khong tu doan
  useEffect(() => {
    function handleChange() {
      setFullscreen(stageRef.current !== null && document.fullscreenElement === stageRef.current)
    }
    document.addEventListener('fullscreenchange', handleChange)
    return () => document.removeEventListener('fullscreenchange', handleChange)
  }, [])

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen()
    } else {
      stageRef.current?.requestFullscreen?.()
    }
  }

  function toggleChat() {
    if (chatHidden || peopleOpen) {
      setChatHiddenAt(null)
      setPeopleOpen(false)
    } else {
      setChatHiddenAt(chat.messages.length)
    }
  }

  function togglePeople() {
    if (!peopleOpen && !chatHidden) {
      setChatHiddenAt(chat.messages.length) // dong chat (van dem tin moi tren nut Tro chuyen)
    }
    setPeopleOpen(!peopleOpen)
  }

  async function togglePip() {
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture()
      } else {
        await stageRef.current?.querySelector('video[data-main]')?.requestPictureInPicture()
      }
    } catch {
      // chua co video (giang vien chua bat camera) hoac trinh duyet tu choi -> bo qua
    }
  }

  // Phim tat: f toan man hinh, c an/hien chat. Bo qua khi dang go chu (o chat)
  // Khong mang phu thuoc: gan lai moi lan render -> luon goi ban ham moi nhat (state moi nhat)
  useEffect(() => {
    function handleKey(event) {
      const target = event.target
      if (event.ctrlKey || event.metaKey || event.altKey || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return
      }
      const key = event.key.toLowerCase()
      if (key === 'f') {
        toggleFullscreen()
      } else if (key === 'c') {
        toggleChat()
      } else {
        return
      }
      event.preventDefault()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  })

  if (courseId === null || sessionId === null || isNotFoundError(tokenState.error) || tokenState.error?.response?.status === 403) {
    return <NotFoundPage />
  }

  const isInstructor = tokenInfo?.canPublish === true
  const backLink = (
    <Link className="text-sm text-teal-700 hover:underline dark:text-teal-400" to={`/courses/${courseId}`}>
      ← Về trang khóa học
    </Link>
  )

  // Gia han: cap nhat ngay tu response (khong cho goi tin LiveKit quay ve); ca lop nhan goi tin "session"
  async function handleExtend(minutes) {
    const response = await client.post(`/courses/${courseId}/live/sessions/${sessionId}/extend`, { minutes })
    setTimeUpdate({ key, data: response.data })
  }

  async function handleEnd() {
    if (!(await confirm({ title: 'Kết thúc buổi học?', message: 'Mọi người trong phòng sẽ bị ngắt kết nối và không vào lại được.', confirmLabel: 'Kết thúc', danger: true }))) {
      return
    }
    setEnding(true)
    try {
      // Backend ket thuc buoi + xoa phong LiveKit -> moi nguoi (ca minh) nhan Disconnected ROOM_DELETED
      await client.post(`/courses/${courseId}/live/sessions/${sessionId}/end`)
    } catch (err) {
      setEnding(false)
      toast(err.response?.data?.message || 'Không kết thúc được buổi học', 'error')
    }
  }

  // 409 khi xin token: buoi chua bat dau hoac da ket thuc
  if (tokenState.key === key && tokenState.error) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-8">
        {backLink}
        <div className="mt-4"><ErrorAlert error={tokenState.error} fallback="Không vào được lớp học" /></div>
      </main>
    )
  }

  // Da bi ngat (buoi ket thuc, vao o tab khac, mat mang qua lau)
  if (room.endReason !== null) {
    const canRetry = room.endReason !== DisconnectReason.ROOM_DELETED
    return (
      <main className="mx-auto max-w-5xl px-4 py-8">
        {backLink}
        <div className={`mt-4 ${cardClass}`}>
          <p className="mb-4">{endMessage(room.endReason)}</p>
          {canRetry && (
            <button className={primaryButtonClass} type="button" onClick={() => setAttempt((n) => n + 1)}>Vào lại lớp</button>
          )}
        </div>
      </main>
    )
  }

  const reconnecting = room.status === ConnectionState.Reconnecting || room.status === ConnectionState.SignalReconnecting

  // Thong bao chung (ca 2 giao dien): sap tu dong, mat mang, loi camera/mic
  const notices = (
    <>
      <ErrorAlert error={room.error ? 'Không kết nối được tới máy chủ lớp học. Kiểm tra mạng rồi thử lại.' : null} />
      {connected && (
        <AutoEndNotice
          autoEndAt={sessionTime?.autoEndAt}
          durationMinutes={sessionTime?.durationMinutes ?? 0}
          onExtend={isInstructor ? handleExtend : null}
        />
      )}
      {reconnecting && (
        <p className="mb-4 rounded-lg bg-amber-50 p-3 text-amber-800 dark:bg-amber-950 dark:text-amber-200" role="status">
          Mất kết nối, đang kết nối lại...
        </p>
      )}
      {room.deviceError && (
        <ErrorAlert error={`Không mở được camera hoặc micro (${room.deviceError.name || room.deviceError.message}). Hãy cho phép trình duyệt dùng camera/micro, đóng các ứng dụng khác đang dùng camera, rồi bấm bật lại.`} />
      )}
    </>
  )

  // ===== Giao dien kieu phong hop cho CA giang vien va hoc vien =====
  // "dark": ep moi lop dark: ben trong -> phong luon toi, khong phu thuoc nut sang/toi cua trang (giong app hop)
  // fixed inset-0: phu ca header/footer cua trang -> toan bo man hinh la phong hop
  // Khac nhau chi o thanh cong cu: giang vien co camera/mic/chia se/ket thuc, hoc vien co cua so noi/roi lop
  const panelOpen = peopleOpen || !chatHidden
  const instructorName = room.participants.find((person) => person.instructor)?.name
  const loading = !tokenInfo || room.status === ConnectionState.Connecting
  return (
    <div ref={stageRef} className="dark fixed inset-0 z-50 flex flex-col bg-slate-950 text-slate-100">
      <header className="flex h-16 shrink-0 items-center gap-2 border-b border-slate-800 bg-slate-900 px-3">
        <Link aria-label="Về trang khóa học" title={isInstructor ? 'Về trang khóa học (buổi học vẫn tiếp tục)' : 'Về trang khóa học'}
          className="rounded-md p-2 hover:bg-slate-800" to={`/courses/${courseId}`}>
          <Icon name="chevron-left" />
        </Link>
        <div className="min-w-0">
          <p className="truncate font-semibold">{tokenInfo?.title ?? 'Lớp trực tuyến'}</p>
          <p className="flex items-center gap-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1 rounded bg-red-600 px-1.5 font-semibold text-white">
              <span className="size-1.5 rounded-full bg-white" aria-hidden="true" />TRỰC TIẾP
            </span>
            {tokenInfo?.startedAt && <ElapsedTime since={tokenInfo.startedAt} />}
          </p>
        </div>

        <div className="ml-auto flex items-center gap-0.5 overflow-x-auto">
          <ToolButton icon="message" label="Trò chuyện" active={!chatHidden && !peopleOpen} badge={unread} shortcut="c" onClick={toggleChat} />
          <ToolButton icon="users" label="Người tham gia" active={peopleOpen} badge={connected ? room.participantCount : 0} neutralBadge onClick={togglePeople} />
          {/* Trinh duyet khong ho tro (Firefox khong co PiP, iPhone khong cho toan man hinh 1 the div) -> an nut */}
          {!isInstructor && document.pictureInPictureEnabled && (
            <ToolButton icon="pip" label="Cửa sổ nổi" title="Cửa sổ nổi: vẫn xem được khi chuyển sang tab khác" onClick={togglePip} />
          )}
          {document.fullscreenEnabled && (
            <ToolButton icon={fullscreen ? 'compress' : 'expand'} label={fullscreen ? 'Thu nhỏ' : 'Toàn màn hình'} shortcut="f" onClick={toggleFullscreen} />
          )}
          {isInstructor && (
            <ToolButton icon="flip" label="Lật hình" active={mirrorSelf} title="Chỉ đổi hình bạn nhìn thấy, học viên luôn thấy hình thật"
              onClick={() => {
                setMirrorSelf(!mirrorSelf)
                saveMirror(!mirrorSelf)
              }} />
          )}
          <span className="mx-2 h-8 w-px shrink-0 bg-slate-700" aria-hidden="true" />
          {isInstructor ? (
            <>
              <ToolButton icon={room.cameraEnabled ? 'video' : 'video-off'} label="Camera" off={!room.cameraEnabled} disabled={!connected} onClick={room.toggleCamera} />
              <ToolButton icon={room.micEnabled ? 'mic' : 'mic-off'} label="Mic" off={!room.micEnabled} disabled={!connected} onClick={room.toggleMic} />
              {canShareScreen && (
                <ToolButton icon="monitor" label={room.screenShareEnabled ? 'Dừng chia sẻ' : 'Chia sẻ'} active={room.screenShareEnabled}
                  disabled={!connected} onClick={room.toggleScreenShare} />
              )}
              <button className={`ml-2 ${leaveButtonClass}`} type="button" disabled={ending} onClick={handleEnd} title="Kết thúc buổi học cho cả lớp">
                <Icon name="end-call" className="text-lg" />
                {ending ? 'Đang kết thúc' : 'Kết thúc'}
              </button>
            </>
          ) : (
            // Hoc vien roi lop = chi ra khoi trang (buoi hoc van tiep tuc cho nguoi khac)
            <Link className={leaveButtonClass} to={`/courses/${courseId}`} title="Rời lớp (buổi học vẫn tiếp tục)">
              <Icon name="log-out" className="text-lg" />
              Rời lớp
            </Link>
          )}
        </div>
      </header>

      <div className="shrink-0 px-4 pt-3 empty:hidden [&>*:last-child]:mb-0">{notices}</div>

      <div className="relative flex min-h-0 flex-1">
        <div className="relative flex min-w-0 flex-1 items-center justify-center p-4">
          {/* Dang chia se: man hinh chiem khung chinh, camera thu nho o goc. Chi giang vien thay hinh minh bi lat */}
          {room.screenTrack ? (
            <div className="relative h-full w-full">
              <TrackView track={room.screenTrack} main />
              {room.cameraTrack && (
                <div className="absolute right-3 bottom-3 w-1/5 min-w-32 overflow-hidden rounded-md border border-white/30 shadow-lg">
                  <TrackView track={room.cameraTrack} mirror={isInstructor && mirrorSelf} className="aspect-video w-full bg-black object-cover" />
                </div>
              )}
            </div>
          ) : room.cameraTrack ? (
            <div className="h-full w-full overflow-hidden rounded-lg">
              <TrackView track={room.cameraTrack} mirror={isInstructor && mirrorSelf} main />
            </div>
          ) : isInstructor ? (
            // Camera tat: anh dai dien lon o giua (giong phong hop) thay vi khung den trong
            <div className="flex flex-col items-center gap-4 text-center">
              <Avatar name={user?.fullName} src={user?.avatarUrl} className="size-40 text-5xl ring-4 ring-slate-700" />
              <p className="text-lg font-semibold">{user?.fullName}</p>
              <p className="text-sm text-slate-400">
                {loading ? 'Đang vào lớp...' : 'Camera đang tắt. Bấm "Camera" hoặc "Chia sẻ" để học viên thấy hình.'}
              </p>
            </div>
          ) : (
            // Hoc vien: giang vien vang mat (chua vao / rot mang / dong tab) khac voi giang vien tat camera
            <div className="flex max-w-md flex-col items-center gap-4 text-center">
              {instructorName && <Avatar name={instructorName} className="size-40 text-5xl ring-4 ring-slate-700" />}
              {instructorName && <p className="text-lg font-semibold">{instructorName}</p>}
              <p className="text-sm text-slate-400">
                {loading
                  ? 'Đang vào lớp...'
                  : room.instructorPresent
                    ? 'Giảng viên chưa bật camera hoặc chia sẻ màn hình.'
                    : 'Giảng viên chưa vào lớp hoặc đang mất kết nối. Vui lòng chờ, hình sẽ tự hiện khi giảng viên quay lại.'}
              </p>
            </div>
          )}
          {/* Am thanh cua giang vien (hoc vien moi co; giang vien khong nghe lai chinh minh) */}
          {room.audioTracks.map((track) => <TrackView key={track.sid} track={track} />)}

          {room.audioBlocked && !isInstructor && (
            <button className={`absolute bottom-6 left-1/2 -translate-x-1/2 ${primaryButtonClass}`} type="button" onClick={room.startAudio}>
              🔊 Bấm để bật âm thanh
            </button>
          )}
        </div>

        {panelOpen && (
          // Man hinh hep (dien thoai): bang phu len video thay vi ep video con ti xiu
          <aside className="w-[340px] shrink-0 border-l border-slate-800 bg-slate-900 max-md:absolute max-md:inset-0 max-md:z-10 max-md:w-full"
            aria-label={peopleOpen ? 'Người tham gia' : 'Trò chuyện'}>
            {peopleOpen ? (
              <PeoplePanel participants={room.participants} onClose={togglePeople} />
            ) : (
              <LiveChatPanel messages={chat.messages} currentUserId={user?.id} canSend={connected} onSend={chat.send}
                onHide={toggleChat} fill />
            )}
          </aside>
        )}
      </div>
    </div>
  )
}

export default LiveRoomPage
