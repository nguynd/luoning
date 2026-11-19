package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.Enrollment;

import java.time.Instant;

public class EnrollmentResponse {

    private final Long id;
    private final Long courseId;
    private final String courseTitle;
    private final String instructorName;
    private final String thumbnailUrl;
    private final double pricePaid;
    private final Instant enrolledAt;
    // Tien do (P1c): thanh tien do + nut "Hoc tiep" tren the khoa hoc
    private final int progressPercent;
    private final int completedLessons;
    private final int totalLessons;
    private final boolean courseCompleted;
    // Bai de "Hoc tiep" mo thang toi; null = da xong ca khoa (hoac khoa chua co bai)
    private final Long resumeLessonId;

    // Vua dang ky xong: chua co tien do nao
    public EnrollmentResponse(Enrollment enrollment) {
        this(enrollment, null);
    }

    public EnrollmentResponse(Enrollment enrollment, CourseProgressResponse progress) {
        this.id = enrollment.getId();
        this.courseId = enrollment.getCourse().getId();
        this.courseTitle = enrollment.getCourse().getTitle();
        this.instructorName = enrollment.getCourse().getInstructor().getFullName();
        this.thumbnailUrl = CourseResponse.thumbnailUrl(enrollment.getCourse());
        this.pricePaid = enrollment.getPricePaid();
        this.enrolledAt = enrollment.getEnrolledAt();
        this.progressPercent = progress == null ? 0 : progress.percent();
        this.completedLessons = progress == null ? 0 : progress.completedLessons();
        this.totalLessons = progress == null ? 0 : progress.totalLessons();
        this.courseCompleted = progress != null && progress.courseCompleted();
        this.resumeLessonId = progress == null || progress.resume() == null ? null : progress.resume().lessonId();
    }

    public int getProgressPercent() {
        return progressPercent;
    }

    public int getCompletedLessons() {
        return completedLessons;
    }

    public int getTotalLessons() {
        return totalLessons;
    }

    public boolean isCourseCompleted() {
        return courseCompleted;
    }

    public Long getResumeLessonId() {
        return resumeLessonId;
    }

    public Long getId() {
        return id;
    }

    public Long getCourseId() {
        return courseId;
    }

    public String getCourseTitle() {
        return courseTitle;
    }

    public String getInstructorName() {
        return instructorName;
    }

    public String getThumbnailUrl() {
        return thumbnailUrl;
    }

    public double getPricePaid() {
        return pricePaid;
    }

    public Instant getEnrolledAt() {
        return enrolledAt;
    }
}
