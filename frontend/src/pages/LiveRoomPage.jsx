import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ConnectionState, DisconnectReason } from 'livekit-client'
import client from '../api/client'
import ErrorAlert from '../components/ErrorAlert'
import LiveChatPanel from '../components/LiveChatPanel'
import { useAuth } from '../context/AuthContext'
import { useLiveChat } from '../hooks/useLiveChat'
import { useLiveRoom } from '../hooks/useLiveRoom'
import { cardClass, dangerButtonClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import { getErrorMessage, isNotFoundError } from '../utils/errors'
import { parseIdParam } from '../utils/slug'
import NotFoundPage from './NotFoundPage'

// Gan 1 track LiveKit vao the <video>/<audio>. track doi -> go khoi the cu, gan vao the moi
function TrackView({ track, mirror, className = 'h-full w-full object-contain' }) {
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
  return <video ref={ref} className={`${className} ${mirror ? '-scale-x-100' : ''}`} playsInline muted />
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
function LiveRoomPage() {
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
    if (!window.confirm('Kết thúc buổi học? Mọi người trong phòng sẽ bị ngắt kết nối.')) {
      return
    }
    setEnding(true)
    try {
      // Backend ket thuc buoi + xoa phong LiveKit -> moi nguoi (ca minh) nhan Disconnected ROOM_DELETED
      await client.post(`/courses/${courseId}/live/sessions/${sessionId}/end`)
    } catch (err) {
      setEnding(false)
      window.alert(err.response?.data?.message || 'Không kết thúc được buổi học')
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

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        {backLink}
        {connected && <span className={`text-sm ${mutedTextClass}`}>👥 {room.participantCount} người trong lớp</span>}
      </div>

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

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          {/* aspect-video: khung 16:9 co dinh -> trang khong nhay khi video bat/tat */}
          <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-slate-900">
            {/* Dang chia se: man hinh chiem khung chinh, camera thu nho o goc (picture-in-picture) */}
            {room.screenTrack ? (
              <>
                <TrackView track={room.screenTrack} />
                {room.cameraTrack && (
                  <div className="absolute right-3 bottom-3 w-1/4 min-w-28 overflow-hidden rounded-md border border-white/30 shadow-lg">
                    <TrackView track={room.cameraTrack} mirror={isInstructor && mirrorSelf} className="aspect-video w-full bg-black object-cover" />
                  </div>
                )}
              </>
            ) : room.cameraTrack ? (
              <TrackView track={room.cameraTrack} mirror={isInstructor && mirrorSelf} />
            ) : (
              <div className="flex h-full items-center justify-center p-4 text-center text-slate-300">
                {!tokenInfo || room.status === ConnectionState.Connecting
                  ? 'Đang vào lớp...'
                  : isInstructor
                    ? 'Camera đang tắt'
                    // Giang vien vang mat (chua vao / rot mang / dong tab) khac voi tat camera
                    : room.instructorPresent
                      ? 'Giảng viên chưa bật camera hoặc chia sẻ màn hình'
                      : 'Giảng viên chưa vào lớp hoặc đang mất kết nối. Vui lòng chờ, hình sẽ tự hiện khi giảng viên quay lại.'}
              </div>
            )}
            {/* Am thanh cua giang vien (hoc vien moi co; giang vien khong nghe lai chinh minh) */}
            {room.audioTracks.map((track) => <TrackView key={track.sid} track={track} />)}

            {room.audioBlocked && !isInstructor && (
              <button className={`absolute bottom-4 left-1/2 -translate-x-1/2 ${primaryButtonClass}`} type="button" onClick={room.startAudio}>
                🔊 Bấm để bật âm thanh
              </button>
            )}
          </div>

          {isInstructor && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button className={secondaryButtonClass} type="button" disabled={!connected} onClick={room.toggleCamera}>
                {room.cameraEnabled ? '📷 Tắt camera' : '📷 Bật camera'}
              </button>
              <button className={secondaryButtonClass} type="button" disabled={!connected} onClick={room.toggleMic}>
                {room.micEnabled ? '🎙️ Tắt mic' : '🎙️ Bật mic'}
              </button>
              {canShareScreen && (
                <button
                  className={room.screenShareEnabled ? primaryButtonClass : secondaryButtonClass}
                  type="button"
                  aria-pressed={room.screenShareEnabled}
                  disabled={!connected}
                  onClick={room.toggleScreenShare}
                >
                  {room.screenShareEnabled ? '🖥️ Dừng chia sẻ' : '🖥️ Chia sẻ màn hình'}
                </button>
              )}
              <button
                className={secondaryButtonClass}
                type="button"
                aria-pressed={mirrorSelf}
                title="Chỉ đổi hình bạn nhìn thấy, học viên luôn thấy hình thật"
                onClick={() => {
                  setMirrorSelf(!mirrorSelf)
                  saveMirror(!mirrorSelf)
                }}
              >
                ↔️ {mirrorSelf ? 'Tắt lật hình' : 'Lật hình như gương'}
              </button>
              <button className={`${dangerButtonClass} ml-auto`} type="button" disabled={ending} onClick={handleEnd}>
                {ending ? 'Đang kết thúc...' : 'Kết thúc buổi học'}
              </button>
            </div>
          )}
          {room.deviceError && (
            <div className="mt-4">
              <ErrorAlert error={`Không mở được camera hoặc micro (${room.deviceError.name || room.deviceError.message}). Hãy cho phép trình duyệt dùng camera/micro, đóng các ứng dụng khác đang dùng camera, rồi bấm bật lại.`} />
            </div>
          )}
        </div>

        {/* Chat cao bang cot video: lop absolute -> danh sach tin dai KHONG keo gian ca hang luoi.
            Dien thoai: nam duoi video, cao co dinh (h-96 trong LiveChatPanel) */}
        <div className="relative lg:min-h-96">
          <div className="lg:absolute lg:inset-0">
            <LiveChatPanel messages={chat.messages} currentUserId={user?.id} canSend={connected} onSend={chat.send} />
          </div>
        </div>
      </div>
    </main>
  )
}

export default LiveRoomPage
