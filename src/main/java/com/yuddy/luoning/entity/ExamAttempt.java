package com.yuddy.luoning.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import org.hibernate.annotations.ColumnDefault;

import java.time.Instant;

// Mot luot thi cua mot hoc vien. Gan voi enrollment: chua dang ky khoa thi khong the co luot thi.
// Duoc lam lai nhieu lan; unique (enrollment, examType, attemptNumber) chan bam "Bat dau" 2 lan cung luc.
// Dat ten rang buoc ro rang de sau nay can xoa/sua thi biet ngay ten.
@Entity
@Table(name = "exam_attempts", uniqueConstraints = @UniqueConstraint(name = "uk_exam_attempts_number",
        columnNames = { "enrollment_id", "exam_type", "attempt_number" }))
public class ExamAttempt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "enrollment_id")
    private Enrollment enrollment;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ExamType examType; // MIDTERM hoac FINAL

    // Lan thu may (1, 2, 3...). Cac luot thi cu trong DB chinh la lan 1.
    @ColumnDefault("1")
    @Column(nullable = false)
    private int attemptNumber;

    @Column(nullable = false, updatable = false)
    private Instant startedAt;

    // Han nop = startedAt + thoi gian lam bai; luu lai vi giang vien co the doi cau hinh sau
    @Column(nullable = false, updatable = false)
    private Instant deadline;

    // null = chua nop
    private Instant submittedAt;

    // Thang diem 10, null khi chua cham
    private Double score;

    private Integer correctCount;

    @Column(nullable = false)
    private int totalQuestions;

    public ExamAttempt() {
    }

    public ExamAttempt(Enrollment enrollment, ExamType examType, int attemptNumber,
            int durationMinutes, int totalQuestions) {
        this.enrollment = enrollment;
        this.examType = examType;
        this.attemptNumber = attemptNumber;
        this.startedAt = Instant.now();
        this.deadline = startedAt.plusSeconds(durationMinutes * 60L);
        this.totalQuestions = totalQuestions;
    }

    public boolean isSubmitted() {
        return submittedAt != null;
    }

    public boolean isExpired() {
        return Instant.now().isAfter(deadline);
    }

    public Long getId() {
        return id;
    }

    public Enrollment getEnrollment() {
        return enrollment;
    }

    public ExamType getExamType() {
        return examType;
    }

    public int getAttemptNumber() {
        return attemptNumber;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public Instant getDeadline() {
        return deadline;
    }

    public Instant getSubmittedAt() {
        return submittedAt;
    }

    public void setSubmittedAt(Instant submittedAt) {
        this.submittedAt = submittedAt;
    }

    public Double getScore() {
        return score;
    }

    public void setScore(Double score) {
        this.score = score;
    }

    public Integer getCorrectCount() {
        return correctCount;
    }

    public void setCorrectCount(Integer correctCount) {
        this.correctCount = correctCount;
    }

    public int getTotalQuestions() {
        return totalQuestions;
    }
}
