package com.yuddy.luoning.entity;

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

import java.time.Instant;

// Tai lieu PDF dinh kem 1 bai giang (slide, de cuong, bai tap...).
// File that nam tren o dia voi ten UUID; ten goc de hien thi va dat ten khi tai ve.
@Entity
@Table(name = "lesson_materials", indexes = @Index(name = "idx_lesson_materials_lesson", columnList = "lesson_id"))
public class LessonMaterial {

    public static final int MAX_TITLE_LENGTH = 200;
    public static final int MAX_PER_LESSON = 10;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lesson_id")
    private Lesson lesson;

    @Column(nullable = false, length = MAX_TITLE_LENGTH)
    private String title; // ten goc, vd "Slide bai 1.pdf"

    @Column(nullable = false, unique = true, length = 64)
    private String fileName; // ten tren o dia: <uuid>.pdf (khong lo duong dan, khong trung)

    @Column(nullable = false)
    private long sizeBytes;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    public LessonMaterial() {
    }

    public LessonMaterial(Lesson lesson, String title, String fileName, long sizeBytes) {
        this.lesson = lesson;
        this.title = title;
        this.fileName = fileName;
        this.sizeBytes = sizeBytes;
    }

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public Lesson getLesson() {
        return lesson;
    }

    public String getTitle() {
        return title;
    }

    public String getFileName() {
        return fileName;
    }

    public long getSizeBytes() {
        return sizeBytes;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
