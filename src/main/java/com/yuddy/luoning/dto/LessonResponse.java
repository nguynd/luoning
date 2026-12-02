package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.Lesson;

// Khong co videoUrl: danh sach bai giang la cong khai, video chi danh cho hoc vien da dang ky
public class LessonResponse {

    private final Long id;
    private final Long courseId;
    private final String title;
    private final int orderIndex;
    private final Integer durationSeconds;
    private final boolean preview;
    // Chi cho biet CO video hay khong (giang vien thay bai nao con thieu), khong lo link video
    private final boolean hasVideo;
    // So file tai lieu dinh kem (chi la so dem, cong khai). Xem/tai file van can quyen day du
    private final long materialCount;

    // Bai vua tao: chua co tai lieu
    public LessonResponse(Lesson lesson) {
        this(lesson, 0);
    }

    public LessonResponse(Lesson lesson, long materialCount) {
        this.materialCount = materialCount;
        this.id = lesson.getId();
        this.courseId = lesson.getCourse().getId();
        this.title = lesson.getTitle();
        this.orderIndex = lesson.getOrderIndex();
        this.durationSeconds = lesson.getDurationSeconds();
        this.preview = lesson.isPreview();
        this.hasVideo = lesson.getVideoFileName() != null || lesson.getVideoUrl() != null;
    }

    public long getMaterialCount() {
        return materialCount;
    }

    public boolean isHasVideo() {
        return hasVideo;
    }

    public Long getId() {
        return id;
    }

    public Long getCourseId() {
        return courseId;
    }

    public String getTitle() {
        return title;
    }

    public int getOrderIndex() {
        return orderIndex;
    }

    public boolean isPreview() {
        return preview;
    }

    public Integer getDurationSeconds() {
        return durationSeconds;
    }
}
