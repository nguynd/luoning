package com.yuddy.luoning.service;

import com.yuddy.luoning.dto.CourseProgressResponse;
import com.yuddy.luoning.dto.LessonProgressResponse;
import com.yuddy.luoning.dto.ProgressRequest;
import com.yuddy.luoning.entity.Enrollment;
import com.yuddy.luoning.entity.Lesson;
import com.yuddy.luoning.entity.LessonProgress;
import com.yuddy.luoning.exception.ApiException;
import com.yuddy.luoning.repository.EnrollmentRepository;
import com.yuddy.luoning.repository.LessonProgressRepository;
import com.yuddy.luoning.repository.LessonRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class ProgressService {

    // Xem >= 90% thoi luong -> tinh la hoan thanh (bo qua phan credit/gioi thieu cuoi video)
    private static final double COMPLETE_RATIO = 0.9;

    private final LessonProgressRepository progressRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final LessonRepository lessonRepository;

    public ProgressService(LessonProgressRepository progressRepository,
            EnrollmentRepository enrollmentRepository,
            LessonRepository lessonRepository) {
        this.progressRepository = progressRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.lessonRepository = lessonRepository;
    }

    // readOnly: chi doc -> Hibernate bo qua buoc kiem tra thay doi (dirty checking) khi ket thuc
    @Transactional(readOnly = true)
    public CourseProgressResponse getCourseProgress(Long courseId, Long userId) {
        Enrollment enrollment = enrollmentRepository.findByUserIdAndCourseId(userId, courseId)
                .orElseThrow(() -> ApiException.forbidden("Ban chua dang ky khoa hoc nay"));
        // 2 cau SQL: danh sach bai + tien do. Phan tinh toan lam trong Java
        List<Lesson> lessons = lessonRepository.findByCourseIdOrderByOrderIndexAsc(courseId);
        List<LessonProgress> rows = progressRepository.findByEnrollmentId(enrollment.getId());
        return ProgressCalculator.calculate(lessons, rows);
    }

    @Transactional
    public LessonProgressResponse saveProgress(Long courseId, Long lessonId, Long userId, ProgressRequest request) {
        // Chi hoc vien da dang ky moi co tien do (khach xem thu bai preview thi khong luu)
        Enrollment enrollment = enrollmentRepository.findByUserIdAndCourseId(userId, courseId)
                .orElseThrow(() -> ApiException.forbidden("Ban chua dang ky khoa hoc nay"));
        Lesson lesson = lessonRepository.findByIdAndCourseId(lessonId, courseId)
                .orElseThrow(() -> ApiException.notFound("Khong tim thay bai giang"));

        // Lan dau xem bai nay -> tao dong moi
        LessonProgress progress = progressRepository.findByEnrollmentIdAndLessonId(enrollment.getId(), lessonId)
                .orElseGet(() -> new LessonProgress(enrollment, lesson));

        Integer duration = lesson.getDurationSeconds();
        boolean hasDuration = duration != null && duration > 0;

        // Quyet dinh thiet ke: TUA CUNG TINH LA TIEN DO (hoc vien da biet noi dung thi tua qua).
        // watchedSeconds = "diem xa nhat da toi" (khong phai so giay xem that).
        // Tua lui de xem lai -> khong lam giam tien do (lay max). Tua toi cuoi -> hoan thanh.
        // Han che (ghi vao bao cao): keo thanh toi cuoi la xong bai -> % chi do muc do da mo bai.
        int position = request.getPositionSeconds();
        if (hasDuration) {
            position = Math.min(position, duration); // client gui 99999 -> kep ve thoi luong
        }
        int furthest = Math.max(progress.getWatchedSeconds(), position);

        progress.setLastPositionSeconds(position);
        progress.setWatchedSeconds(furthest);
        progress.setUpdatedAt(Instant.now()); // dung cho "hoc tiep" (bai mo gan nhat)

        // Toi >= 90% thoi luong -> hoan thanh (bo qua credit cuoi video). Da hoan thanh thi giu nguyen.
        // Bai khong co thoi luong (chua nhap) -> mo ra xem la tinh hoan thanh
        if (!hasDuration || furthest >= Math.ceil(duration * COMPLETE_RATIO)) {
            progress.markCompleted();
        }

        // save: dong moi -> INSERT; dong cu da duoc quan ly -> Hibernate tu UPDATE khi commit
        return new LessonProgressResponse(progressRepository.save(progress));
    }
}
