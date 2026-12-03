package com.yuddy.luoning.service;

import com.yuddy.luoning.dto.EnrollmentResponse;
import com.yuddy.luoning.entity.Course;
import com.yuddy.luoning.entity.CourseStatus;
import com.yuddy.luoning.entity.Enrollment;
import com.yuddy.luoning.entity.Lesson;
import com.yuddy.luoning.entity.LessonProgress;
import com.yuddy.luoning.entity.User;
import com.yuddy.luoning.exception.ApiException;
import com.yuddy.luoning.repository.EnrollmentRepository;
import com.yuddy.luoning.repository.LessonProgressRepository;
import com.yuddy.luoning.repository.LessonRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class EnrollmentService {

    private final EnrollmentRepository enrollmentRepository;
    private final CourseService courseService;
    private final UserService userService;
    private final LessonRepository lessonRepository;
    private final LessonProgressRepository progressRepository;
    private final NotificationService notificationService;

    public EnrollmentService(EnrollmentRepository enrollmentRepository,
            CourseService courseService,
            UserService userService,
            LessonRepository lessonRepository,
            LessonProgressRepository progressRepository,
            NotificationService notificationService) {
        this.enrollmentRepository = enrollmentRepository;
        this.courseService = courseService;
        this.userService = userService;
        this.lessonRepository = lessonRepository;
        this.progressRepository = progressRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public EnrollmentResponse enroll(Long courseId, Long userId) {
        Course course = courseService.findCourse(courseId); // không có → 404

        // Chi dang ky moi duoc khoa dang ban
        if (course.getStatus() != CourseStatus.PUBLISHED) {
            throw ApiException.notFound("Khong tim thay khoa hoc");
        }

        if (enrollmentRepository.existsByUserIdAndCourseId(userId, courseId)) {
            throw ApiException.conflict("Ban da dang ky khoa hoc nay");
        }
        // Khoa co phi: chi vao hoc duoc sau khi VNPay xac nhan thanh toan (IPN), khong dang ky thang.
        // 402 Payment Required: ma HTTP danh rieng cho "can tra tien"
        if (course.getPrice() > 0) {
            throw new ApiException(HttpStatus.PAYMENT_REQUIRED, "Khoa hoc co phi, vui long thanh toan qua VNPay");
        }

        User user = userService.getById(userId);
        Enrollment enrollment = new Enrollment(user, course, course.getPrice());
        EnrollmentResponse response = new EnrollmentResponse(enrollmentRepository.save(enrollment));
        notificationService.notifyNewEnrollment(course);
        return response;
    }

    @Transactional(readOnly = true)
    public List<EnrollmentResponse> getMyEnrollments(Long userId) {
        List<Enrollment> enrollments = enrollmentRepository.findByUserIdOrderByEnrolledAtDesc(userId);
        if (enrollments.isEmpty()) {
            return List.of(); // "in ()" rong: khong can hoi DB
        }

        // Tong cong 3 cau SQL du hoc vien co 3 hay 30 khoa:
        // 1. enrollment + course + giang vien, 2. bai cua moi khoa, 3. tien do cua moi enrollment
        List<Long> courseIds = enrollments.stream().map(e -> e.getCourse().getId()).toList();
        List<Long> enrollmentIds = enrollments.stream().map(Enrollment::getId).toList();

        // groupingBy giu thu tu xuat hien -> bai trong moi khoa van theo orderIndex
        Map<Long, List<Lesson>> lessonsByCourse = lessonRepository.findByCourseIdInOrderByOrderIndexAsc(courseIds)
                .stream()
                .collect(Collectors.groupingBy(lesson -> lesson.getCourse().getId()));
        Map<Long, List<LessonProgress>> rowsByEnrollment = progressRepository.findByEnrollmentIdIn(enrollmentIds)
                .stream()
                .collect(Collectors.groupingBy(row -> row.getEnrollment().getId()));

        // Dung lai ProgressCalculator (P1b) -> % va "hoc tiep" giong het trang bai hoc
        return enrollments.stream()
                .map(enrollment -> new EnrollmentResponse(enrollment, ProgressCalculator.calculate(
                        lessonsByCourse.getOrDefault(enrollment.getCourse().getId(), List.of()),
                        rowsByEnrollment.getOrDefault(enrollment.getId(), List.of()))))
                .toList();
    }

    public boolean isEnrolled(Long userId, Long courseId) {
        return enrollmentRepository.existsByUserIdAndCourseId(userId, courseId);
    }

}
