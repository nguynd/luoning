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

    public EnrollmentResponse(Enrollment enrollment) {
        this.id = enrollment.getId();
        this.courseId = enrollment.getCourse().getId();
        this.courseTitle = enrollment.getCourse().getTitle();
        this.instructorName = enrollment.getCourse().getInstructor().getFullName();
        this.thumbnailUrl = CourseResponse.thumbnailUrl(enrollment.getCourse());
        this.pricePaid = enrollment.getPricePaid();
        this.enrolledAt = enrollment.getEnrolledAt();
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
