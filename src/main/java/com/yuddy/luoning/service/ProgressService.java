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

import java.time.Duration;
import java.time.Instant;
import java.util.List;

@Service
public class ProgressService {

    // Xem >= 90% thoi luong -> tinh la hoan thanh (bo qua phan credit/gioi thieu cuoi video)
    private static final double COMPLETE_RATIO = 0.9;

    // Hoc vien xem toc do 2x: 15 giay that = 30 giay video -> van phai duoc cong du
    private static final int MAX_PLAYBACK_RATE = 2;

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

        // Khong tin so lieu tu client: so giay xem them khong the nhieu hon thoi gian that da troi qua
        // (nhan toc do phat toi da). Script gui "60" lien tuc -> gan nhu khong duoc cong them.
        // KHONG cong them "giay du phong" moi request: gui don dap 20 lan se duoc cong 20 lan du phong.
        // Xem toc do thuong (1x) da co du 2 lan khoang trong cho mang cham.
        // LUU Y: chia so nguyen + luon doi updatedAt = now -> phan le bi mat moi lan.
        // Frontend gui duoi ~500ms/lan (vd 400ms: 400*2/1000 = 0) thi KHONG BAO GIO duoc cong giay nao.
        // Frontend phai gui theo nhip ~15 giay (cong don delta o client). Neu can gui day hon:
        // chi doi updatedAt them dung phan thoi gian da tinh, khong doi thang toi now.
        Instant now = Instant.now();
        int delta = request.getWatchedDelta();
        if (progress.getUpdatedAt() != null) {
            long elapsedMillis = Duration.between(progress.getUpdatedAt(), now).toMillis();
            delta = (int) Math.min(delta, elapsedMillis * MAX_PLAYBACK_RATE / 1000);
        }
        // Lan dau (chua co updatedAt): chi gioi han boi @Max(60) trong ProgressRequest

        // Kep trong [0, thoi luong]
        int position = request.getPositionSeconds();
        int watched = progress.getWatchedSeconds() + delta;
        if (hasDuration) {
            position = Math.min(position, duration);
            watched = Math.min(watched, duration);
        }
        progress.setLastPositionSeconds(position);
        progress.setWatchedSeconds(watched);
        progress.setUpdatedAt(now);

        // Bai khong co thoi luong (chua nhap) -> khong tinh duoc 90%, mo ra xem la tinh hoan thanh
        if (!hasDuration || watched >= Math.ceil(duration * COMPLETE_RATIO)) {
            progress.markCompleted();
        }

        // save: dong moi -> INSERT; dong cu da duoc quan ly -> Hibernate tu UPDATE khi commit
        return new LessonProgressResponse(progressRepository.save(progress));
    }
}
