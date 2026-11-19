import { useCallback, useEffect, useRef, useState } from 'react'
import client from '../api/client'

// Gui tien do 15 giay 1 lan khi dang phat (va ngay khi pause / tua xong / het video / roi trang)
const SEND_INTERVAL_MS = 15000

// Vi tri da luu nam trong 5% cuoi video -> mo lai tu dau (xem lai bai da xong), khong tua toi doan credit
const RESTART_RATIO = 0.95

// Luu tien do xem video cua 1 bai + tua toi cho dang xem do khi mo lai.
// enabled = false (khach, giang vien, hoc vien chua dang ky xem thu) -> khong goi API nao.
// Tra ve cac handler de gan vao <video ref={videoRef} {...handlers}>
// va completedIds (Set id bai da xong) de hien dau check o danh sach bai.
export default function useLessonProgress(courseId, lessonId, enabled) {
  const videoRef = useRef(null)
  const positionRef = useRef(0) // vi tri moi nhat, doc duoc ca khi <video> da bi go khoi trang
  const lastSentRef = useRef(null) // vi tri da gui lan truoc -> khong gui lai so trung
  const savedRef = useRef(null) // vi tri da luu tren server, chua tua toi
  // Video da phat/tua it nhat 1 lan chua. Bai KHONG CO VIDEO (hoac chua bam play) thi khong bao gio gui:
  // neu khong, roi trang se gui positionSeconds = 0 -> ghi de vi tri dang xem do tren server
  const playedRef = useRef(false)
  // useState (khong phai useRef): dau check phai HIEN len giao dien ngay khi bai vua xong
  const [completedIds, setCompletedIds] = useState(() => new Set())
  const url = `/courses/${courseId}/lessons/${lessonId}/progress`

  // leaving = true: trang sap dong -> request axios binh thuong co the bi trinh duyet huy giua chung.
  // fetch + keepalive: trinh duyet van gui xong du tab da dong.
  const send = useCallback((leaving = false) => {
    const position = Math.floor(positionRef.current)
    if (!enabled || !playedRef.current || position === lastSentRef.current) {
      return
    }
    lastSentRef.current = position
    const body = { positionSeconds: position }

    if (leaving) {
      fetch(client.defaults.baseURL + url, {
        method: 'PUT',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
        },
        body: JSON.stringify(body),
      }).catch(() => {})
      return
    }
    // Loi luu tien do khong hien cho nguoi dung: chay ngam, lan gui sau se cap nhat lai
    client.put(url, body)
      .then((response) => {
        if (response.data.completed) {
          // Tao Set MOI: React so sanh tham chieu, sua Set cu (add) thi khong render lai
          setCompletedIds((prev) => (prev.has(response.data.lessonId) ? prev : new Set(prev).add(response.data.lessonId)))
        }
      })
      .catch(() => {})
  }, [enabled, url])

  // Tua toi vi tri da luu: chi khi video da biet thoi luong VA hoc vien chua tu bam phat/tua
  const applySaved = useCallback(() => {
    const video = videoRef.current
    const saved = savedRef.current
    if (!video || saved === null || video.readyState < 1) {
      return // readyState < 1: chua co metadata, doi su kien loadedmetadata
    }
    savedRef.current = null // chi tua 1 lan
    if (video.currentTime > 0 || saved >= video.duration * RESTART_RATIO) {
      return
    }
    video.currentTime = saved
    positionRef.current = saved
  }, [])

  // Doi bai: reset trang thai, lay vi tri da luu cua bai nay
  useEffect(() => {
    positionRef.current = 0
    playedRef.current = false
    lastSentRef.current = null
    savedRef.current = null
    if (!enabled) {
      return
    }
    let cancelled = false
    client.get(`/courses/${courseId}/progress`)
      .then((response) => {
        if (cancelled) {
          return
        }
        const rows = response.data.lessons
        setCompletedIds(new Set(rows.filter((item) => item.completed).map((item) => item.lessonId)))
        const row = rows.find((item) => item.lessonId === Number(lessonId))
        if (!row) {
          return
        }
        lastSentRef.current = row.lastPositionSeconds // tua toi vi tri nay thi khong gui lai
        savedRef.current = row.lastPositionSeconds
        applySaved() // metadata co the da tai xong truoc khi API tra ve
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [courseId, lessonId, enabled, applySaved])

  // Nhip 15 giay khi dang phat + gui lan cuoi khi chuyen bai / roi trang trong app
  useEffect(() => {
    if (!enabled) {
      return
    }
    const timer = setInterval(() => {
      if (videoRef.current && !videoRef.current.paused) {
        send()
      }
    }, SEND_INTERVAL_MS)

    // Dong tab, tai lai trang, chuyen sang tab khac (tren dien thoai: bam nut Home)
    const handleHidden = () => {
      if (document.visibilityState === 'hidden') {
        send(true)
      }
    }
    document.addEventListener('visibilitychange', handleHidden)

    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', handleHidden)
      send() // bam "Bai tiep theo" / link khac: van con o trong app nen axios gui binh thuong
    }
  }, [enabled, send])

  const track = (event) => { positionRef.current = event.currentTarget.currentTime }
  // Doc currentTime ngay trong su kien: "seeked" co the chay TRUOC "timeupdate" -> positionRef con so cu
  const trackAndSend = (event) => {
    track(event)
    send()
  }

  const handlers = {
    onLoadedMetadata: applySaved,
    // Chi danh dau "da xem" khi hoc vien bam play hoac tua. KHONG dua vao timeupdate:
    // mot so trinh duyet ban timeupdate ngay khi tai video (currentTime = 0) du chua ai bam gi
    onPlay: () => { playedRef.current = true },
    onTimeUpdate: track,
    onPause: trackAndSend,
    onSeeked: (event) => { // tua cung tinh la tien do -> luu ngay
      playedRef.current = true
      trackAndSend(event)
    },
    onEnded: trackAndSend,
  }

  return { videoRef, handlers, completedIds }
}
