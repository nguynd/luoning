package com.yuddy.luoning.service;

import com.yuddy.luoning.dto.CourseStudentResponse;
import com.yuddy.luoning.dto.PageResponse;
import com.yuddy.luoning.entity.Enrollment;
import com.yuddy.luoning.entity.ExamType;
import com.yuddy.luoning.entity.Lesson;
import com.yuddy.luoning.entity.LessonProgress;
import com.yuddy.luoning.repository.EnrollmentRepository;
import com.yuddy.luoning.repository.ExamAttemptRepository;
import com.yuddy.luoning.repository.ExamAttemptRepository.AttemptCountView;
import com.yuddy.luoning.repository.LessonProgressRepository;
import com.yuddy.luoning.repository.LessonRepository;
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
import java.util.stream.Collectors;

// Giang vien xem hoc vien cua khoa minh kem diem va tien do hoc
@Service
public class CourseStudentService {

    private final CourseService courseService;
    private final EnrollmentRepository enrollmentRepository;
    private final ExamAttemptRepository examAttemptRepository;
    private final ExamAttemptService examAttemptService;
    private final LessonRepository lessonRepository;
    private final LessonProgressRepository progressRepository;

    public CourseStudentService(CourseService courseService,
            EnrollmentRepository enrollmentRepository,
            ExamAttemptRepository examAttemptRepository,
            ExamAttemptService examAttemptService,
            LessonRepository lessonRepository,
            LessonProgressRepository progressRepository) {
        this.courseService = courseService;
        this.enrollmentRepository = enrollmentRepository;
        this.examAttemptRepository = examAttemptRepository;
        this.examAttemptService = examAttemptService;
        this.lessonRepository = lessonRepository;
        this.progressRepository = progressRepository;
    }

    @Transactional
    public PageResponse<CourseStudentResponse> getStudents(Long courseId, String query, int page, int size, Long userId) {
        courseService.findOwnedCourse(courseId, userId); // 404 / 403

        // Cham "luoi": hoc vien dong trinh duyet khi het gio thi diem chua co -> cham truoc khi doc diem
        examAttemptService.gradeExpiredAttempts(courseId);

        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, 100),
                Sort.by(Sort.Direction.DESC, "enrolledAt"));
        String keyword = query == null ? "" : query.trim().toLowerCase();
        // Escape bang "!" giong tim nguoi dung o admin: "a_b" tim dung chu "a_b"
        Page<Enrollment> enrollments = keyword.isEmpty()
                ? enrollmentRepository.findByCourseId(courseId, pageable) // 1 SQL (+ COUNT)
                : enrollmentRepository.searchByCourseId(courseId,
                        "%" + keyword.replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%", pageable);

        // So lan lam cua CA TRANG trong 1 cau SQL thay vi 2 cau cho moi hoc vien
        List<Long> ids = enrollments.getContent().stream().map(Enrollment::getId).toList();
        Map<Long, Map<ExamType, Long>> counts = new HashMap<>();
        Map<Long, List<LessonProgress>> rowsByEnrollment = new HashMap<>();
        if (!ids.isEmpty()) {
            for (AttemptCountView row : examAttemptRepository.countByEnrollmentIds(ids)) {
                counts.computeIfAbsent(row.getEnrollmentId(), k -> new EnumMap<>(ExamType.class))
                        .put(row.getExamType(), row.getTotal());
            }
            // Tien do cua ca trang trong 1 cau SQL, giong cach dem lan lam o tren
            rowsByEnrollment = progressRepository.findByEnrollmentIdIn(ids).stream()
                    .collect(Collectors.groupingBy(row -> row.getEnrollment().getId()));
        }
        // Moi hoc vien cung 1 khoa -> danh sach bai chi can doc 1 lan
        List<Lesson> lessons = lessonRepository.findByCourseIdOrderByOrderIndexAsc(courseId);

        // Dung lai ProgressCalculator -> % o bang nay khop voi % hoc vien thay o "Khoa hoc cua toi"
        Map<Long, List<LessonProgress>> progressRows = rowsByEnrollment;
        return new PageResponse<>(enrollments.map(e -> new CourseStudentResponse(e,
                counts.getOrDefault(e.getId(), Map.of()),
                ProgressCalculator.calculate(lessons, progressRows.getOrDefault(e.getId(), List.of())))));
    }
}
