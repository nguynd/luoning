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
import jakarta.persistence.Table;

// Cau tra loi cho 1 CourseQuestion (Q1). Quan he: CourseQuestion 1 - n CourseAnswer.
// Index (question_id, created_at): mo 1 cau hoi -> lay cac tra loi theo thu tu thoi gian
@Entity
@Table(name = "course_answers",
        indexes = @Index(name = "idx_course_answers_question", columnList = "question_id, created_at"))
public class CourseAnswer {

    public static final int MAX_BODY_LENGTH = 5000;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "question_id")
    private CourseQuestion question;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User author;

    @Column(nullable = false, length = MAX_BODY_LENGTH)
    private String body;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    public CourseAnswer() {
    }

    public CourseAnswer(CourseQuestion question, User author, String body) {
        this.question = question;
        this.author = author;
        this.body = body;
    }

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public CourseQuestion getQuestion() {
        return question;
    }

    public User getAuthor() {
        return author;
    }

    public String getBody() {
        return body;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
