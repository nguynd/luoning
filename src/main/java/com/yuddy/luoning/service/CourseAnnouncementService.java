package com.yuddy.luoning.service;

import com.yuddy.luoning.dto.CourseAnnouncementRequest;
import com.yuddy.luoning.dto.CourseAnnouncementResponse;
import com.yuddy.luoning.dto.PageResponse;
import com.yuddy.luoning.entity.Course;
import com.yuddy.luoning.entity.CourseAnnouncement;
import com.yuddy.luoning.exception.ApiException;
import com.yuddy.luoning.repository.CourseAnnouncementRepository;
import com.yuddy.luoning.entity.NotificationType;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// "Cap nhat" cua khoa hoc (N3): giang vien / admin dang, sua, xoa; nguoi trong lop doc.
// Sau nay (N1) moi lan dang se tao them thong bao chuong cho tung hoc vien
@Service
public class CourseAnnouncementService {

    private final CourseAnnouncementRepository announcementRepository;
    private final CourseService courseService;
    private final UserService userService;
    private final NotificationService notificationService;

    public CourseAnnouncementService(CourseAnnouncementRepository announcementRepository,
            CourseService courseService,
            UserService userService,
            NotificationService notificationService) {
        this.announcementRepository = announcementRepository;
        this.courseService = courseService;
        this.userService = userService;
        this.notificationService = notificationService;
    }

    // Moi nhat truoc
    @Transactional(readOnly = true)
    public PageResponse<CourseAnnouncementResponse> getAnnouncements(Long courseId, int page, int size, Long userId) {
        courseService.requireMember(courseId, userId);
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, 20),
                Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id")));
        return new PageResponse<>(announcementRepository.findByCourseId(courseId, pageable)
                .map(CourseAnnouncementResponse::new));
    }

    @Transactional
    public CourseAnnouncementResponse create(Long courseId, CourseAnnouncementRequest request, Long userId) {
        Course course = requireModerator(courseId, userId);
        CourseAnnouncement announcement = new CourseAnnouncement(course, userService.getById(userId));
        apply(announcement, request);
        CourseAnnouncement saved = announcementRepository.save(announcement);
        // Cung transaction: dang loi (rollback) -> khong co thong bao "ma" nao duoc gui
        notificationService.notifyCourseStudents(course, NotificationType.COURSE_ANNOUNCEMENT,
                saved.getAuthor().getFullName() + " đã đăng cập nhật trong «" + course.getTitle() + "»: "
                        + saved.getTitle(),
                NotificationService.learnLink(course, "tab=updates"), userId);
        return new CourseAnnouncementResponse(saved);
    }

    // Sua: vd ghi nham gio live. updatedAt doi -> FE hien "(da sua)"
    @Transactional
    public CourseAnnouncementResponse update(Long courseId, Long announcementId, CourseAnnouncementRequest request,
            Long userId) {
        requireModerator(courseId, userId);
        CourseAnnouncement announcement = findAnnouncement(courseId, announcementId);
        apply(announcement, request);
        // saveAndFlush: chay UPDATE ngay -> @PreUpdate gan updatedAt TRUOC khi tao response
        // (de toi luc commit moi UPDATE thi response tra ve van mang updatedAt cu)
        return new CourseAnnouncementResponse(announcementRepository.saveAndFlush(announcement));
    }

    @Transactional
    public void delete(Long courseId, Long announcementId, Long userId) {
        requireModerator(courseId, userId);
        announcementRepository.delete(findAnnouncement(courseId, announcementId));
    }

    private void apply(CourseAnnouncement announcement, CourseAnnouncementRequest request) {
        announcement.setTitle(request.title().trim());
        announcement.setBody(request.body().trim());
    }

    // Nguoi trong lop truoc (nguoi ngoai -> 401/403/404), roi moi xet co phai giang vien / admin
    private Course requireModerator(Long courseId, Long userId) {
        Course course = courseService.requireMember(courseId, userId);
        if (!courseService.isModerator(course, userId)) {
            throw ApiException.forbidden("Chỉ giảng viên của khóa mới đăng cập nhật được");
        }
        return course;
    }

    private CourseAnnouncement findAnnouncement(Long courseId, Long announcementId) {
        return announcementRepository.findByIdAndCourseId(announcementId, courseId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy bản cập nhật"));
    }
}
