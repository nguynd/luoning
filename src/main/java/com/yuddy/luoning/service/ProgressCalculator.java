package com.yuddy.luoning.service;

import com.yuddy.luoning.dto.CourseProgressResponse;
import com.yuddy.luoning.dto.CourseProgressResponse.Resume;
import com.yuddy.luoning.dto.LessonProgressResponse;
import com.yuddy.luoning.entity.Lesson;
import com.yuddy.luoning.entity.LessonProgress;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

// Tinh tien do tu danh sach bai + cac dong tien do. Khong goi DB -> de test, dung lai duoc
// (trang "Khoa hoc cua toi", bang hoc vien cua giang vien).
public final class ProgressCalculator {

    private ProgressCalculator() {
    }

    // lessons: cac bai cua khoa, sap theo thu tu. rows: tien do cua 1 enrollment trong khoa do
    public static CourseProgressResponse calculate(List<Lesson> lessons, List<LessonProgress> rows) {
        Map<Long, LessonProgress> byLesson = rows.stream()
                .collect(Collectors.toMap(row -> row.getLesson().getId(), Function.identity()));

        int completed = 0;
        long watched = 0;
        long learned = 0; // phan thoi luong "da hoc" de tinh %: bai xong tinh tron thoi luong
        long total = 0;
        for (Lesson lesson : lessons) {
            int duration = lesson.getDurationSeconds() == null ? 0 : lesson.getDurationSeconds();
            total += duration;
            LessonProgress row = byLesson.get(lesson.getId());
            if (row == null) {
                continue;
            }
            int seen = Math.min(row.getWatchedSeconds(), duration);
            watched += seen;
            if (row.isCompleted()) {
                completed++;
                // Xong o muc 90% van tinh 100% bai do, neu khong ca khoa xong chi duoc ~90%
                learned += duration;
            } else {
                learned += seen;
            }
        }

        int percent;
        if (total > 0) {
            percent = (int) (learned * 100 / total);
        } else {
            // Khoa chua nhap thoi luong -> tinh theo so bai
            percent = lessons.isEmpty() ? 0 : completed * 100 / lessons.size();
        }
        boolean courseCompleted = !lessons.isEmpty() && completed == lessons.size();
        // Lam tron xuong: chua xong het thi khong duoc hien 100%
        if (!courseCompleted) {
            percent = Math.min(percent, 99);
        }

        List<LessonProgressResponse> lessonRows = rows.stream().map(LessonProgressResponse::new).toList();
        return new CourseProgressResponse(completed, lessons.size(), watched, total, percent, courseCompleted,
                findResume(lessons, byLesson, rows), lessonRows);
    }

    // Neu hoc LAN LUOT tu bai 1: hoc xong bai nao thi tien do dat minPercent? -> giao dien chen
    // bai kiem tra ngay sau bai do. Dung DUNG cong thuc cua calculate (bai xong tinh tron thoi luong,
    // chua xong het thi toi da 99%) -> khop voi luc startExam kiem tra.
    // null: khong yeu cau (min <= 0) hoac khoa chua co bai
    public static Long unlockLessonId(List<Lesson> lessons, int minPercent) {
        if (minPercent <= 0 || lessons.isEmpty()) {
            return null;
        }
        long total = 0;
        for (Lesson lesson : lessons) {
            total += lesson.getDurationSeconds() == null ? 0 : lesson.getDurationSeconds();
        }
        long learned = 0;
        for (int i = 0; i < lessons.size(); i++) {
            Lesson lesson = lessons.get(i);
            learned += lesson.getDurationSeconds() == null ? 0 : lesson.getDurationSeconds();
            int done = i + 1;
            int percent = total > 0 ? (int) (learned * 100 / total) : done * 100 / lessons.size();
            if (done < lessons.size()) {
                percent = Math.min(percent, 99);
            }
            if (percent >= minPercent) {
                return lesson.getId();
            }
        }
        return lessons.get(lessons.size() - 1).getId();
    }

    // Nut "Hoc tiep":
    // 1. Bai xem gan nhat chua xong -> mo bai do, tua toi cho dang xem
    // 2. Bai gan nhat da xong (vd vua xem xong bai 5) -> bai chua xong KE TIEP (bai 6),
    //    het khoa thi vong lai tim tu dau (bai 3 bo qua luc truoc)
    // 3. Chua xem bai nao -> bai 1. Xong het -> null
    private static Resume findResume(List<Lesson> lessons, Map<Long, LessonProgress> byLesson,
            List<LessonProgress> rows) {
        LessonProgress latest = rows.stream()
                .max(Comparator.comparing(LessonProgress::getUpdatedAt))
                .orElse(null);
        if (latest != null && !latest.isCompleted()) {
            return new Resume(latest.getLesson().getId(), latest.getLastPositionSeconds());
        }

        int start = 0;
        if (latest != null) {
            for (int i = 0; i < lessons.size(); i++) {
                if (lessons.get(i).getId().equals(latest.getLesson().getId())) {
                    start = i + 1;
                    break;
                }
            }
        }
        // Duyet tu "start" toi cuoi, roi vong lai tu dau: (start + k) % size
        for (int k = 0; k < lessons.size(); k++) {
            Lesson lesson = lessons.get((start + k) % lessons.size());
            LessonProgress row = byLesson.get(lesson.getId());
            if (row == null || !row.isCompleted()) {
                return new Resume(lesson.getId(), row == null ? 0 : row.getLastPositionSeconds());
            }
        }
        return null;
    }
}
