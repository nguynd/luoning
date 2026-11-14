package com.yuddy.luoning.service;

import com.yuddy.luoning.dto.LiveSessionRequest;
import com.yuddy.luoning.dto.LiveSessionResponse;
import com.yuddy.luoning.dto.LiveTokenResponse;
import com.yuddy.luoning.entity.Course;
import com.yuddy.luoning.entity.LiveSession;
import com.yuddy.luoning.entity.LiveSessionStatus;
import com.yuddy.luoning.entity.User;
import com.yuddy.luoning.exception.ApiException;
import com.yuddy.luoning.repository.EnrollmentRepository;
import com.yuddy.luoning.repository.LiveSessionRepository;
import com.yuddy.luoning.security.LiveKitTokenService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

// Spring chi quyet dinh AI vao phong nao voi QUYEN gi, VAO LUC NAO; video do LiveKit truyen
@Service
public class LiveService {

    private final CourseService courseService;
    private final UserService userService;
    private final EnrollmentRepository enrollmentRepository;
    private final LiveSessionRepository liveSessionRepository;
    private final LiveKitTokenService liveKitTokenService;
    private final LiveKitRoomClient liveKitRoomClient;
    private final String serverUrl;

    public LiveService(CourseService courseService,
            UserService userService,
            EnrollmentRepository enrollmentRepository,
            LiveSessionRepository liveSessionRepository,
            LiveKitTokenService liveKitTokenService,
            LiveKitRoomClient liveKitRoomClient,
            @Value("${app.livekit.url}") String serverUrl) {
        this.courseService = courseService;
        this.userService = userService;
        this.enrollmentRepository = enrollmentRepository;
        this.liveSessionRepository = liveSessionRepository;
        this.liveKitTokenService = liveKitTokenService;
        this.liveKitRoomClient = liveKitRoomClient;
        this.serverUrl = serverUrl;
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
        if (session.getStatus() != LiveSessionStatus.LIVE) {
            throw ApiException.conflict("Buoi hoc chua bat dau hoac da ket thuc");
        }

        User user = userService.getById(userId);
        // identity phai duy nhat trong phong: dung id (ten co the trung nhau)
        String token = liveKitTokenService.createToken("user-" + userId, user.getFullName(),
                session.getRoomName(), isInstructor);
        return new LiveTokenResponse(serverUrl, session.getRoomName(), token, isInstructor);
    }

    // ---------- Chi giang vien cua khoa ----------

    @Transactional
    public LiveSessionResponse createSession(Long courseId, LiveSessionRequest request, Long userId) {
        Course course = courseService.findOwnedCourse(courseId, userId);
        checkNotInPast(request);
        LiveSession session = new LiveSession(course, request.title().trim(), request.scheduledAt(),
                request.durationMinutes());
        return new LiveSessionResponse(liveSessionRepository.save(session));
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
