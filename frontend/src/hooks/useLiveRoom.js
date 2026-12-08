import { useCallback, useEffect, useRef, useState } from 'react'
import { ConnectionState, DisconnectReason, Room, RoomEvent, Track } from 'livekit-client'

// Chup lai trang thai phong tai 1 thoi diem -> React chi can render tu snapshot nay.
// Doc lai TOAN BO tu room moi khi co su kien: don gian hon cong/tru tung track, kho lech trang thai
function takeSnapshot(room, canPublish) {
  let cameraTrack = null
  let screenTrack = null
  const audioTracks = []
  // Giang vien: xem lai track cua chinh minh. Hoc vien: chi giang vien duoc phat (token) ->
  // track nao trong phong cung la cua giang vien
  const publications = canPublish
    ? [...room.localParticipant.trackPublications.values()]
    : [...room.remoteParticipants.values()].flatMap((participant) => [...participant.trackPublications.values()])
  for (const publication of publications) {
    if (!publication.track || publication.isMuted) {
      continue
    }
    if (publication.source === Track.Source.Camera) {
      cameraTrack = publication.track
    } else if (publication.source === Track.Source.ScreenShare) {
      screenTrack = publication.track
    } else if (publication.kind === Track.Kind.Audio && !canPublish) {
      // Mic + am thanh tab duoc chia se. Giang vien KHONG phat lai am thanh cua chinh minh (hu tieng)
      audioTracks.push(publication.track)
    }
  }
  // Hoc vien: giang vien co dang trong phong khong? Chi giang vien co quyen phat (canPublish) ->
  // phan biet "giang vien chua vao / rot mang" voi "giang vien dang o day nhung tat camera"
  const instructorPresent = canPublish
    || [...room.remoteParticipants.values()].some((participant) => participant.permissions?.canPublish)
  return {
    instructorPresent,
    cameraTrack,
    screenTrack,
    audioTracks,
    participantCount: room.remoteParticipants.size + 1, // + chinh minh
    // Danh sach "Nguoi tham gia" (giao dien giang vien). name = ho ten backend dat trong token, identity = "user-<id>"
    participants: [
      { id: room.localParticipant.identity, name: room.localParticipant.name, instructor: canPublish, self: true },
      ...[...room.remoteParticipants.values()].map((participant) => ({
        id: participant.identity,
        name: participant.name || participant.identity,
        instructor: Boolean(participant.permissions?.canPublish),
        self: false,
      })),
    ],
    cameraEnabled: room.localParticipant.isCameraEnabled,
    micEnabled: room.localParticipant.isMicrophoneEnabled,
    screenShareEnabled: room.localParticipant.isScreenShareEnabled,
  }
}

const EMPTY = {
  instructorPresent: false, cameraTrack: null, screenTrack: null, audioTracks: [], participantCount: 0, participants: [],
  cameraEnabled: false, micEnabled: false, screenShareEnabled: false,
}
const INITIAL = {
  tokenInfo: null,
  status: ConnectionState.Disconnected,
  snapshot: EMPTY,
  endReason: null, // ly do bi ngat: phong bi xoa = buoi hoc ket thuc
  error: null, // loi ket noi
  deviceError: null, // giang vien khong mo duoc camera/mic
  audioBlocked: false,
}

const CHAT_TOPIC = 'chat' // trung ChatService.CHAT_TOPIC o backend
const SESSION_TOPIC = 'session' // trung LiveService.SESSION_TOPIC: thay doi cua buoi hoc (gia han)
const decoder = new TextDecoder()

// Ket noi 1 phong LiveKit. tokenInfo = { serverUrl, token, canPublish } tu API /token (null = chua co).
// handlers.onChat(messages): tin chat moi; handlers.onSession(data): buoi hoc thay doi (gia han)
export function useLiveRoom(tokenInfo, handlers) {
  const roomRef = useRef(null)
  // Giu callback moi nhat trong ref: doi handlers KHONG duoc lam effect ket noi lai phong
  const handlersRef = useRef(handlers)
  useEffect(() => {
    handlersRef.current = handlers
  }, [handlers])
  // Moi trang thai gan voi tokenInfo da tao ra no. Token moi (bam "Vao lai lop") -> tu coi nhu INITIAL,
  // khong can setState "reset" ngay trong effect
  const [data, setData] = useState(INITIAL)
  const current = data.tokenInfo === tokenInfo ? data : INITIAL

  useEffect(() => {
    if (!tokenInfo) {
      return
    }
    let cancelled = false
    const { serverUrl, token, canPublish } = tokenInfo
    // Chi cap nhat khi effect nay con hieu luc; ban ghi cu cua token khac thi bo di
    const patch = (changes) => {
      if (!cancelled) {
        setData((prev) => ({ ...(prev.tokenInfo === tokenInfo ? prev : { ...INITIAL, tokenInfo }), ...changes }))
      }
    }
    // adaptiveStream: hoc vien chi nhan do phan giai vua khung video; dynacast: khong ai xem thi ngung ma hoa
    const room = new Room({ adaptiveStream: true, dynacast: true })
    roomRef.current = { room, patch, canPublish }

    const refresh = () => patch({ snapshot: takeSnapshot(room, canPublish) })
    const trackEvents = [
      RoomEvent.TrackSubscribed, RoomEvent.TrackUnsubscribed, RoomEvent.TrackMuted, RoomEvent.TrackUnmuted,
      RoomEvent.LocalTrackPublished, RoomEvent.LocalTrackUnpublished,
      RoomEvent.ParticipantConnected, RoomEvent.ParticipantDisconnected,
    ]
    trackEvents.forEach((event) => room.on(event, refresh))
    room.on(RoomEvent.ConnectionStateChanged, (status) => patch({ status }))
    room.on(RoomEvent.Disconnected, (reason) => patch({ endReason: reason ?? DisconnectReason.UNKNOWN_REASON }))
    // Trinh duyet chan tu phat am thanh khi nguoi dung chua bam gi tren trang -> can 1 nut "Bat am thanh"
    room.on(RoomEvent.AudioPlaybackStatusChanged, () => patch({ audioBlocked: !room.canPlaybackAudio }))
    room.on(RoomEvent.MediaDevicesError, (err) => patch({ deviceError: err }))
    room.on(RoomEvent.DataReceived, (payload, participant, kind, topic) => {
      // Token cua moi nguoi deu canPublishData=false -> chi SERVER gui duoc (participant = undefined).
      // Goi tin tu 1 nguoi trong phong la bat thuong -> bo qua, khong tin
      if (participant) {
        return
      }
      let data
      try {
        data = JSON.parse(decoder.decode(payload))
      } catch {
        return // goi tin hong -> bo qua
      }
      if (topic === CHAT_TOPIC) {
        handlersRef.current?.onChat?.([data])
      } else if (topic === SESSION_TOPIC) {
        handlersRef.current?.onSession?.(data)
      }
    })

    async function start() {
      try {
        await room.connect(serverUrl, token)
      } catch (err) {
        // StrictMode: cleanup da ngat ket noi lan 1 -> connect bao loi; patch tu bo qua vi cancelled
        patch({ error: err })
        return
      }
      if (cancelled) {
        return
      }
      patch({ snapshot: takeSnapshot(room, canPublish), audioBlocked: !room.canPlaybackAudio })
      if (canPublish) {
        try {
          // Gop camera + mic: trinh duyet chi hoi quyen 1 lan
          await room.localParticipant.enableCameraAndMicrophone()
        } catch (err) {
          // Tu choi quyen / khong co camera / camera dang bi app khac dung
          patch({ deviceError: err })
        }
        refresh()
      }
    }
    start()

    return () => {
      cancelled = true
      room.removeAllListeners() // go listener TRUOC: tu ngat thi khong bao "buoi hoc ket thuc"
      room.disconnect() // tat camera, roi phong; dong tab thi LiveKit tu xu ly (pagehide)
      roomRef.current = null
    }
  }, [tokenInfo])

  // Bat/tat camera hoac mic cua giang vien
  const toggleDevice = useCallback(async (kind) => {
    const entry = roomRef.current
    if (!entry) {
      return
    }
    const { room, patch } = entry
    const participant = room.localParticipant
    patch({ deviceError: null })
    try {
      if (kind === 'camera') {
        await participant.setCameraEnabled(!participant.isCameraEnabled)
      } else if (kind === 'mic') {
        await participant.setMicrophoneEnabled(!participant.isMicrophoneEnabled)
      } else {
        // audio: true -> Chrome hien o "Chia se am thanh" (vd. chieu video co tieng tu 1 tab)
        await participant.setScreenShareEnabled(!participant.isScreenShareEnabled, { audio: true })
      }
    } catch (err) {
      // Bam "Huy" o hop chon man hinh cung nem NotAllowedError -> khong phai loi, bo qua
      if (!(kind === 'screen' && err?.name === 'NotAllowedError')) {
        patch({ deviceError: err })
      }
    }
    patch({ snapshot: takeSnapshot(room, entry.canPublish) })
  }, [])
  const toggleCamera = useCallback(() => toggleDevice('camera'), [toggleDevice])
  const toggleMic = useCallback(() => toggleDevice('mic'), [toggleDevice])
  // Dung chia se bang thanh "Dung chia se" cua trinh duyet -> LiveKit tu go track -> LocalTrackUnpublished -> refresh
  const toggleScreenShare = useCallback(() => toggleDevice('screen'), [toggleDevice])

  // Phai goi trong su kien click cua nguoi dung (chinh sach autoplay cua trinh duyet)
  const startAudio = useCallback(async () => {
    const entry = roomRef.current
    if (entry) {
      await entry.room.startAudio()
      entry.patch({ audioBlocked: !entry.room.canPlaybackAudio })
    }
  }, [])

  return {
    status: current.status,
    ...current.snapshot,
    endReason: current.endReason,
    error: current.error,
    deviceError: current.deviceError,
    audioBlocked: current.audioBlocked,
    toggleCamera,
    toggleMic,
    toggleScreenShare,
    startAudio,
  }
}
