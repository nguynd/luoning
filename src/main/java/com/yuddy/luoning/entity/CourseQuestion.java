package com.yuddy.luoning.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

// Cau hoi trong muc "Hoi dap" cua khoa hoc (Q1), giong Udemy Q&A: hoc vien hoi, giang vien / hoc vien khac tra loi,
// moi nguoi trong khoa deu xem duoc -> thanh bo FAQ cho nguoi sau.
// Ten CourseQuestion (khong phai Question): Question da la cau hoi trong NGAN HANG DE THI.
// - lesson: cau hoi ve 1 bai cu the; NULL = cau hoi chung cua ca khoa (NULL la cach SQL noi "khong co", cau 160)
// - answerCount: so cau tra loi, LUU SAN (phi chuan hoa) de danh sach khong phai COUNT tung cau hoi
// Index (course_id, created_at): danh sach "moi nhat" cua 1 khoa khong quet ca bang
@Entity
@Table(name = "course_questions",
        indexes = @Index(name = "idx_course_questions_course", columnList = "course_id, created_at"))
public class CourseQuestion {

    public static final int MAX_TITLE_LENGTH = 200;
    public static final int MAX_BODY_LENGTH = 5000;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id")
    private Course course;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "lesson_id")
    private Lesson lesson;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User author;

    @Column(nullable = false, length = MAX_TITLE_LENGTH)
    private String title;

    @Column(nullable = false, length = MAX_BODY_LENGTH)
    private String body;

    // Da duoc giai dap (nguoi hoi hoac giang vien danh dau) -> nguoi sau biet cau nay co loi giai
    @Column(nullable = false)
    private boolean resolved;

    @Column(nullable = false)
    private int answerCount;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    public CourseQuestion() {
    }

    public CourseQuestion(Course course, Lesson lesson, User author, String title, String body) {
        this.course = course;
        this.lesson = lesson;
        this.author = author;
        this.title = title;
        this.body = body;
    }

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public Course getCourse() {
        return course;
    }

    public Lesson getLesson() {
        return lesson;
    }

    public User getAuthor() {
        return author;
    }

    public String getTitle() {
        return title;
    }

    public String getBody() {
        return body;
    }

    public boolean isResolved() {
        return resolved;
    }

    public void setResolved(boolean resolved) {
        this.resolved = resolved;
    }

    public int getAnswerCount() {
        return answerCount;
    }

    public void setAnswerCount(int answerCount) {
        this.answerCount = answerCount;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
