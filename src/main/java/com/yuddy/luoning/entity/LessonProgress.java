package com.yuddy.luoning.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.Instant;

// Tien do 1 hoc vien (qua enrollment) trong 1 bai. Moi cap (enrollment, bai) chi 1 dong.
// Gan voi enrollment chu khong phai user: tien do la "trong khoa hoc da dang ky",
// va lay duoc diem/tien do cung 1 cho khi lam bang hoc vien cho giang vien.
@Entity
@Table(name = "lesson_progress",
        uniqueConstraints = @UniqueConstraint(columnNames = { "enrollment_id", "lesson_id" }))
public class LessonProgress {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "enrollment_id")
    private Enrollment enrollment;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lesson_id")
    private Lesson lesson;

    // Vi tri dang xem do (giay) -> lan sau mo lai tua toi day
    @Column(nullable = false)
    private int lastPositionSeconds;

    // "Diem xa nhat da toi" trong video (tua toi cung tinh), toi da = thoi luong bai.
    // Giu ten cot watched_seconds: doi ten cot thi ddl-auto tao cot moi, cot cu NOT NULL lam INSERT loi
    @Column(nullable = false)
    private int watchedSeconds;

    // Xem >= 90% -> hoan thanh. Da hoan thanh thi giu nguyen (xem lai tu dau khong mat dau tick)
    @Column(nullable = false)
    private boolean completed;

    private Instant completedAt;

    // Lan cap nhat cuoi -> tim "bai dang hoc do gan nhat" cho nut Hoc tiep
    @Column(nullable = false)
    private Instant updatedAt;

    public LessonProgress() {
    }

    public LessonProgress(Enrollment enrollment, Lesson lesson) {
        this.enrollment = enrollment;
        this.lesson = lesson;
    }

    public Long getId() {
        return id;
    }

    public Enrollment getEnrollment() {
        return enrollment;
    }

    public Lesson getLesson() {
        return lesson;
    }

    public int getLastPositionSeconds() {
        return lastPositionSeconds;
    }

    public void setLastPositionSeconds(int lastPositionSeconds) {
        this.lastPositionSeconds = lastPositionSeconds;
    }

    public int getWatchedSeconds() {
        return watchedSeconds;
    }

    public void setWatchedSeconds(int watchedSeconds) {
        this.watchedSeconds = watchedSeconds;
    }

    public boolean isCompleted() {
        return completed;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }

    // Danh dau hoan thanh 1 lan duy nhat, giu thoi diem hoan thanh dau tien
    public void markCompleted() {
        if (!completed) {
            completed = true;
            completedAt = Instant.now();
        }
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
