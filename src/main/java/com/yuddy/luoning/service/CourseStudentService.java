package com.yuddy.luoning.service;

import com.yuddy.luoning.dto.CourseStudentResponse;
import com.yuddy.luoning.dto.PageResponse;
import com.yuddy.luoning.entity.Enrollment;
import com.yuddy.luoning.entity.ExamType;
import com.yuddy.luoning.repository.EnrollmentRepository;
import com.yuddy.luoning.repository.ExamAttemptRepository;
import com.yuddy.luoning.repository.ExamAttemptRepository.AttemptCountView;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

// Giang vien xem hoc vien cua khoa minh kem diem
@Service
public class CourseStudentService {

    private final CourseService courseService;
    private final EnrollmentRepository enrollmentRepository;
    private final ExamAttemptRepository examAttemptRepository;
    private final ExamAttemptService examAttemptService;

    public CourseStudentService(CourseService courseService,
            EnrollmentRepository enrollmentRepository,
            ExamAttemptRepository examAttemptRepository,
            ExamAttemptService examAttemptService) {
        this.courseService = courseService;
        this.enrollmentRepository = enrollmentRepository;
        this.examAttemptRepository = examAttemptRepository;
        this.examAttemptService = examAttemptService;
    }

    @Transactional
    public PageResponse<CourseStudentResponse> getStudents(Long courseId, int page, int size, Long userId) {
        courseService.findOwnedCourse(courseId, userId); // 404 / 403

        // Cham "luoi": hoc vien dong trinh duyet khi het gio thi diem chua co -> cham truoc khi doc diem
        examAttemptService.gradeExpiredAttempts(courseId);

        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, 100),
                Sort.by(Sort.Direction.DESC, "enrolledAt"));
        Page<Enrollment> enrollments = enrollmentRepository.findByCourseId(courseId, pageable); // 1 SQL (+ COUNT)

        // So lan lam cua CA TRANG trong 1 cau SQL thay vi 2 cau cho moi hoc vien
        List<Long> ids = enrollments.getContent().stream().map(Enrollment::getId).toList();
        Map<Long, Map<ExamType, Long>> counts = new HashMap<>();
        if (!ids.isEmpty()) {
            for (AttemptCountView row : examAttemptRepository.countByEnrollmentIds(ids)) {
                counts.computeIfAbsent(row.getEnrollmentId(), k -> new EnumMap<>(ExamType.class))
                        .put(row.getExamType(), row.getTotal());
            }
        }

        return new PageResponse<>(enrollments.map(
                e -> new CourseStudentResponse(e, counts.getOrDefault(e.getId(), Map.of()))));
    }
}
