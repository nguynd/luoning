package com.yuddy.luoning.service;

import com.yuddy.luoning.dto.LiveSessionRequest;
import com.yuddy.luoning.dto.LiveSessionResponse;
import com.yuddy.luoning.dto.LiveSessionTimeResponse;
import com.yuddy.luoning.dto.LiveTokenResponse;
import com.yuddy.luoning.entity.Course;
import com.yuddy.luoning.entity.LiveSession;
import com.yuddy.luoning.entity.LiveSessionStatus;
import com.yuddy.luoning.entity.User;
import com.yuddy.luoning.exception.ApiException;
import com.yuddy.luoning.repository.EnrollmentRepository;
import com.yuddy.luoning.repository.LiveSessionRepository;
import com.yuddy.luoning.security.LiveKitTokenService;
import com.yuddy.luoning.entity.NotificationType;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

// Spring chi quyet dinh AI vao phong nao voi QUYEN gi, VAO LUC NAO; video do LiveKit truyen
@Service
public class LiveService {

    // Kenh LiveKit bao thay doi cua buoi hoc (gia han); chat dung kenh "chat"
    public static final String SESSION_TOPIC = "session";

    private final CourseService courseService;
    private final UserService userService;
    private final EnrollmentRepository enrollmentRepository;
    private final LiveSessionRepository liveSessionRepository;
    private final LiveKitTokenService liveKitTokenService;
    private final LiveKitRoomClient liveKitRoomClient;
    private final JsonMapper jsonMapper;
    private final NotificationService notificationService;

    // Gio live trong cau thong bao: theo gio Viet Nam (server co the chay UTC khi deploy)
    private static final DateTimeFormatter LIVE_TIME =
            DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy").withZone(ZoneId.of("Asia/Ho_Chi_Minh"));
    private final String serverUrl;
    private final Duration autoEndGrace;

    public LiveService(CourseService courseService,
            UserService userService,
            EnrollmentRepository enrollmentRepository,
            LiveSessionRepository liveSessionRepository,
            LiveKitTokenService liveKitTokenService,
            LiveKitRoomClient liveKitRoomClient,
            JsonMapper jsonMapper,
            @Value("${app.livekit.url}") String serverUrl,
            @Value("${app.live.auto-end-grace-minutes:30}") long autoEndGraceMinutes,
            NotificationService notificationService) {
        this.courseService = courseService;
        this.userService = userService;
        this.enrollmentRepository = enrollmentRepository;
        this.liveSessionRepository = liveSessionRepository;
        this.liveKitTokenService = liveKitTokenService;
        this.liveKitRoomClient = liveKitRoomClient;
        this.jsonMapper = jsonMapper;
        this.notificationService = notificationService;
        this.serverUrl = serverUrl;
        this.autoEndGrace = Duration.ofMinutes(autoEndGraceMinutes);
    }

    // ---------- Ca giang vien va hoc vien ----------

    @Transactional(readOnly = true)
    public List<LiveSessionResponse> getSessions(Long courseId, Long userId) {
        checkMember(courseService.findCourse(courseId), userId);
        return liveSessionRepository.findByCourseIdOrderByScheduledAtDesc(courseId).stream()
                .map(LiveSessionResponse::new)
                .toList();
    }

    // Chi cap token khi buoi hoc dang LIVE -> ngoai gio hoc khong ai vao phong duoc
    @Transactional(readOnly = true)
    public LiveTokenResponse getToken(Long courseId, Long sessionId, Long userId) {
        Course course = courseService.findCourse(courseId);
        boolean isInstructor = checkMember(course, userId);
        LiveSession session = findSession(courseId, sessionId);
        if (!isLive(session)) {
            throw ApiException.conflict("Buoi hoc chua bat dau hoac da ket thuc");
        }

        User user = userService.getById(userId);
        // identity phai duy nhat trong phong: dung id (ten co the trung nhau)
        String token = liveKitTokenService.createToken("user-" + userId, user.getFullName(),
                session.getRoomName(), isInstructor);
        return new LiveTokenResponse(serverUrl, session.getRoomName(), token, isInstructor,
                session.getDurationMinutes(), session.getAutoEndAt(autoEndGrace), session.getTitle(),
                session.getStartedAt());
    }

    // ---------- Chi giang vien cua khoa ----------

    @Transactional
    public LiveSessionResponse createSession(Long courseId, LiveSessionRequest request, Long userId) {
        Course course = courseService.findOwnedCourse(courseId, userId);
        checkNotInPast(request);
        LiveSession session = liveSessionRepository.save(new LiveSession(course, request.title().trim(),
                request.scheduledAt(), request.durationMinutes()));
        notificationService.notifyCourseStudents(course, NotificationType.LIVE_SCHEDULED,
                "Buổi học trực tuyến \"" + session.getTitle() + "\" của khóa «" + course.getTitle()
                        + "» được lên lịch lúc " + LIVE_TIME.format(session.getScheduledAt()),
                NotificationService.learnLink(course, "tab=live"), userId);
        return new LiveSessionResponse(session);
    }

    @Transactional
    public LiveSessionResponse updateSession(Long courseId, Long sessionId, LiveSessionRequest request, Long userId) {
        courseService.findOwnedCourse(courseId, userId);
        LiveSession session = findSession(courseId, sessionId);
        requireStatus(session, LiveSessionStatus.SCHEDULED, "Chi sua duoc buoi hoc chua bat dau");
        checkNotInPast(request);
        session.setTitle(request.title().trim());
        session.setScheduledAt(request.scheduledAt());
        session.setDurationMinutes(request.durationMinutes());
        return new LiveSessionResponse(session);
    }

    @Transactional
    public void deleteSession(Long courseId, Long sessionId, Long userId) {
        courseService.findOwnedCourse(courseId, userId);
        LiveSession session = findSession(courseId, sessionId);
        requireStatus(session, LiveSessionStatus.SCHEDULED, "Chi xoa duoc buoi hoc chua bat dau");
        liveSessionRepository.delete(session);
    }

    @Transactional
    public LiveSessionResponse startSession(Long courseId, Long sessionId, Long userId) {
        courseService.findOwnedCourse(courseId, userId);
        LiveSession session = findSession(courseId, sessionId);
        requireStatus(session, LiveSessionStatus.SCHEDULED, "Buoi hoc da bat dau hoac da ket thuc");
        if (liveSessionRepository.existsByCourseIdAndStatus(courseId, LiveSessionStatus.LIVE)) {
            throw ApiException.conflict("Khoa hoc dang co mot buoi hoc khac dang dien ra");
        }
        session.start();
        return new LiveSessionResponse(session);
    }

    @Transactional
    public LiveSessionResponse endSession(Long courseId, Long sessionId, Long userId) {
        courseService.findOwnedCourse(courseId, userId);
        LiveSession session = findSession(courseId, sessionId);
        requireStatus(session, LiveSessionStatus.LIVE, "Buoi hoc khong o trang thai dang dien ra");
        session.end();
        // Token LiveKit chi kiem tra luc vao phong -> phai chu dong dong phong de dua moi nguoi ra
        liveKitRoomClient.deleteRoomAfterCommit(session.getRoomName());
        return new LiveSessionResponse(session);
    }

    // Gia han buoi dang dien ra (L5b). Tong thoi luong khong qua MAX (giong luc tao buoi) -> phong
    // khong mo mai. Bao ca phong qua LiveKit SAU KHI commit de canh bao "sap dong" cap nhat ngay
    @Transactional
    public LiveSessionTimeResponse extendSession(Long courseId, Long sessionId, int minutes, Long userId) {
        courseService.findOwnedCourse(courseId, userId);
        LiveSession session = findSession(courseId, sessionId);
        // isLive: con dang LIVE va CHUA qua gio (tac vu ngam co the chua kip dong)
        if (!isLive(session)) {
            throw ApiException.conflict("Buoi hoc khong o trang thai dang dien ra");
        }
        int newDuration = session.getDurationMinutes() + minutes;
        if (newDuration > LiveSession.MAX_DURATION_MINUTES) {
            throw ApiException.badRequest("Tong thoi luong buoi hoc toi da " + LiveSession.MAX_DURATION_MINUTES
                    + " phut (hien tai " + session.getDurationMinutes() + " phut)");
        }
        session.setDurationMinutes(newDuration);

        LiveSessionTimeResponse response = new LiveSessionTimeResponse(newDuration, session.getAutoEndAt(autoEndGrace));
        liveKitRoomClient.sendDataAfterCommit(session.getRoomName(), SESSION_TOPIC, jsonMapper.writeValueAsBytes(response));
        return response;
    }

    // ---------- Dung chung voi ChatService ----------

    // Buoi hoc + vai tro cua nguoi goi trong khoa
    public record MemberSession(LiveSession session, boolean instructor) {
    }

    // Giang vien cua khoa hoac hoc vien da dang ky; nguoi khac -> 403; buoi khong thuoc khoa -> 404
    public MemberSession requireMemberSession(Long courseId, Long sessionId, Long userId) {
        boolean instructor = checkMember(courseService.findCourse(courseId), userId);
        return new MemberSession(findSession(courseId, sessionId), instructor);
    }

    // Dang LIVE va chua qua gio (tac vu ngam co the chua kip chay, toi da 1 phut)
    public boolean isLive(LiveSession session) {
        return session.getStatus() == LiveSessionStatus.LIVE && !session.isOverdue(Instant.now(), autoEndGrace);
    }

    // ---------- Tac vu ngam (LiveSessionScheduler goi) ----------

    // Ket thuc cac buoi LIVE qua gio + dong phong LiveKit; tra ve so buoi da ket thuc
    @Transactional
    public int endOverdueSessions() {
        Instant now = Instant.now();
        int count = 0;
        for (LiveSession session : liveSessionRepository.findByStatus(LiveSessionStatus.LIVE)) {
            if (session.isOverdue(now, autoEndGrace)) {
                session.end();
                liveKitRoomClient.deleteRoomAfterCommit(session.getRoomName());
                count++;
            }
        }
        return count;
    }

    // ---------- Ham phu ----------

    // Tra ve true neu la giang vien cua khoa; hoc vien da dang ky -> false; nguoi khac -> 403
    private boolean checkMember(Course course, Long userId) {
        if (course.getInstructor().getId().equals(userId)) {
            return true;
        }
        if (enrollmentRepository.existsByUserIdAndCourseId(userId, course.getId())) {
            return false;
        }
        throw ApiException.forbidden("Ban chua dang ky khoa hoc nay");
    }

    private LiveSession findSession(Long courseId, Long sessionId) {
        return liveSessionRepository.findByIdAndCourseId(sessionId, courseId)
                .orElseThrow(() -> ApiException.notFound("Khong tim thay buoi hoc"));
    }

    private void requireStatus(LiveSession session, LiveSessionStatus expected, String message) {
        if (session.getStatus() != expected) {
            throw ApiException.conflict(message);
        }
    }

    // Cho phep lech 5 phut (dong ho may giang vien, thoi gian dien form)
    private void checkNotInPast(LiveSessionRequest request) {
        if (request.scheduledAt().isBefore(Instant.now().minus(5, ChronoUnit.MINUTES))) {
            throw ApiException.badRequest("Thoi gian bat dau khong duoc o qua khu");
        }
    }
}
