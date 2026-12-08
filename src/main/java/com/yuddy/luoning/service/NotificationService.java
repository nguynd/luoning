package com.yuddy.luoning.service;

import com.yuddy.luoning.dto.NotificationResponse;
import com.yuddy.luoning.dto.PageResponse;
import com.yuddy.luoning.entity.Course;
import com.yuddy.luoning.entity.Notification;
import com.yuddy.luoning.entity.NotificationType;
import com.yuddy.luoning.entity.Role;
import com.yuddy.luoning.exception.ApiException;
import com.yuddy.luoning.repository.EnrollmentRepository;
import com.yuddy.luoning.repository.NotificationRepository;
import com.yuddy.luoning.repository.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

// Chuong thong bao (N1).
// - Phan TAO thong bao duoc cac service khac goi TRONG transaction cua su kien goc (dang cap nhat, tra loi,
//   len lich live, dat cau hoi, dang ky): su kien rollback -> thong bao cung rollback, khong co thong bao "ma".
// - Phan DOC (danh sach, dem chua doc, danh dau da doc) cho nguoi dang dang nhap, chi thay thong bao cua minh.
// - FE hoi lai so chua doc moi 30 giay (polling). Day tuc thi (SSE/WebSocket) de o huong phat trien.
@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final UserRepository userRepository;

    public NotificationService(NotificationRepository notificationRepository,
            EnrollmentRepository enrollmentRepository,
            UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.userRepository = userRepository;
    }

    // ---------- Duong dan FE khi bam vao thong bao ----------

    // Trang hoc theo khoa, KHONG theo bai: /courses/11/learn -> FE tu chon bai dang hoc do roi mo dung tab.
    // Link luu trong DB nen khong duoc phu thuoc id bai (bai co the bi xoa / doi thu tu sau nay)
    public static String learnLink(Course course, String query) {
        return "/courses/" + course.getId() + "/learn?" + query;
    }

    public static String instructorLink(Course course, String path) {
        return "/instructor/courses/" + course.getId() + path;
    }

    // ---------- Tao thong bao (goi tu service khac) ----------

    public void notifyUser(Long recipientId, NotificationType type, Course course, String message, String link) {
        notificationRepository.save(
                new Notification(userRepository.getReferenceById(recipientId), type, course, message, link));
    }

    // Ca lop (moi hoc vien da dang ky), tru nguoi gay ra su kien (vd admin dang cap nhat ma cung la hoc vien).
    // getReferenceById: chi tao "proxy" mang id, KHONG SELECT tung user -> 50 hoc vien = 50 INSERT, 0 SELECT user
    public void notifyCourseStudents(Course course, NotificationType type, String message, String link,
            Long excludeUserId) {
        List<Notification> batch = new ArrayList<>();
        for (Long userId : enrollmentRepository.findUserIdsByCourseId(course.getId())) {
            if (!userId.equals(excludeUserId)) {
                batch.add(new Notification(userRepository.getReferenceById(userId), type, course, message, link));
            }
        }
        notificationRepository.saveAll(batch);
    }

    // Co hoc vien dang ky -> bao giang vien, GOP theo khoa: con dong chua doc cua khoa nay thi tang dem,
    // khong thi tao dong moi. 30 nguoi dang ky trong ngay = 1 dong "30 hoc vien moi", khong phai 30 dong.
    // Ke ho nhan: 2 nguoi dang ky DUNG cung luc co the tao 2 dong (chap nhan, ghi trong bao cao)
    public void notifyNewEnrollment(Course course) {
        Long instructorId = course.getInstructor().getId();
        String link = instructorLink(course, "/students");
        notificationRepository
                .findFirstByRecipientIdAndTypeAndCourseIdAndReadFalse(instructorId, NotificationType.NEW_ENROLLMENT,
                        course.getId())
                .ifPresentOrElse(
                        existing -> existing.merge(enrollmentMessage(existing.getGroupCount() + 1, course)),
                        () -> notifyUser(instructorId, NotificationType.NEW_ENROLLMENT, course,
                                enrollmentMessage(1, course), link));
    }

    // Giang vien gui duyet -> bao MOI admin, bam vao mo hang cho duyet.
    // Gui lai (rut ve sua roi gui tiep) ma admin chua doc dong cu -> cap nhat dong cu, khong tao them dong
    public void notifyCourseSubmitted(Course course) {
        String message = course.getInstructor().getFullName() + " gửi duyệt khóa «" + course.getTitle() + "»";
        for (Long adminId : userRepository.findActiveIdsByRole(Role.ADMIN)) {
            notificationRepository
                    .findFirstByRecipientIdAndTypeAndCourseIdAndReadFalse(adminId, NotificationType.COURSE_SUBMITTED,
                            course.getId())
                    .ifPresentOrElse(
                            existing -> existing.merge(message),
                            () -> notifyUser(adminId, NotificationType.COURSE_SUBMITTED, course, message, "/admin/reviews"));
        }
    }

    // Ket qua kiem duyet -> giang vien cua khoa; bam vao mo trang quan ly khoa (the Trang thai hien ly do).
    // Duyet/tu choi xong: thong bao "gui duyet" cua moi admin cho khoa nay coi nhu da xu ly
    public void notifyReviewResult(Course course, NotificationType type, String reason) {
        String title = "«" + course.getTitle() + "»";
        String message = switch (type) {
            case COURSE_APPROVED -> "Khóa " + title + " đã được duyệt và xuất bản";
            case COURSE_REJECTED -> "Khóa " + title + " chưa được duyệt: " + reason;
            case COURSE_TAKEN_DOWN -> "Khóa " + title + " đã bị admin gỡ: " + reason;
            default -> throw new IllegalArgumentException("Khong phai loai ket qua kiem duyet: " + type);
        };
        notifyUser(course.getInstructor().getId(), type, course, message, instructorLink(course, ""));
        if (type != NotificationType.COURSE_TAKEN_DOWN) {
            notificationRepository.markReadByCourseAndType(course.getId(), NotificationType.COURSE_SUBMITTED);
        }
    }

    private static String enrollmentMessage(int count, Course course) {
        return count + " học viên mới đã đăng ký khóa «" + course.getTitle() + "»";
    }

    // ---------- Doc (nguoi dang dang nhap) ----------

    // Moi nhat truoc (theo lan cuoi co su kien: dong vua gop them cung nhay len dau)
    @Transactional(readOnly = true)
    public PageResponse<NotificationResponse> getMine(Long userId, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, 50),
                Sort.by(Sort.Direction.DESC, "occurredAt").and(Sort.by(Sort.Direction.DESC, "id")));
        return new PageResponse<>(notificationRepository.findByRecipientId(userId, pageable)
                .map(NotificationResponse::new));
    }

    @Transactional(readOnly = true)
    public long countUnread(Long userId) {
        return notificationRepository.countByRecipientIdAndReadFalse(userId);
    }

    @Transactional
    public NotificationResponse markRead(Long userId, Long notificationId) {
        Notification notification = notificationRepository.findByIdAndRecipientId(notificationId, userId)
                .orElseThrow(() -> ApiException.notFound("Khong tim thay thong bao"));
        notification.setRead(true);
        return new NotificationResponse(notification);
    }

    @Transactional
    public void markAllRead(Long userId) {
        notificationRepository.markAllRead(userId);
    }

    // Tien ich cho cac service goi: nguoi gay su kien CHINH LA nguoi nhan thi khong tu bao cho minh
    public static boolean isSelf(Long actorId, Long recipientId) {
        return Objects.equals(actorId, recipientId);
    }
}
