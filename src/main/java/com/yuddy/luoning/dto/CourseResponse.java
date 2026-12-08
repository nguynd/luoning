package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.Course;
import com.yuddy.luoning.entity.CourseStatus;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;

public class CourseResponse {

    private final Long id;
    private final String title;
    private final String subtitle;
    private final String description;
    private final List<String> learningOutcomes;
    private final List<String> requirements;
    private final List<String> targetAudience;
    private final String thumbnailUrl;
    private final double price;
    private final Long instructorId;
    private final String instructorName;
    // Khoi "Giang vien" o trang khoa hoc (P3). Instructor da duoc nap de lay ten -> khong them truy van
    private final String instructorAvatarUrl;
    private final String instructorBio;
    private final CourseStatus status;
    // "IT" de loc/sua, "Công nghệ thông tin" de hien thi
    private final String category;
    private final String categoryLabel;
    // Kiem duyet: ly do bi tu choi (giang vien sua theo) va luc gui duyet
    private final String rejectionReason;
    private final Instant submittedAt;
    // null khi API khong can thong ke (vd vua tao/sua khoa hoc)
    private final CourseStats stats;

    public CourseResponse(Course course) {
        this(course, null);
    }

    public CourseResponse(Course course, CourseStats stats) {
        this.id = course.getId();
        this.title = course.getTitle();
        this.subtitle = course.getSubtitle();
        this.description = course.getDescription();
        this.learningOutcomes = splitLines(course.getLearningOutcomes());
        this.requirements = splitLines(course.getRequirements());
        this.targetAudience = splitLines(course.getTargetAudience());
        this.thumbnailUrl = thumbnailUrl(course);
        this.price = course.getPrice();
        this.instructorId = course.getInstructor().getId();
        this.instructorName = course.getInstructor().getFullName();
        this.instructorAvatarUrl = UserResponse.avatarUrl(course.getInstructor());
        this.instructorBio = course.getInstructor().getBio();
        this.status = course.getStatus();
        this.category = course.getCategory().name();
        this.categoryLabel = course.getCategory().getLabel();
        this.rejectionReason = course.getRejectionReason();
        this.submittedAt = course.getSubmittedAt();
        this.stats = stats;
    }

    // Duong dan tuong doi, frontend tu ghep voi dia chi backend.
    // ?v=<ten file>: doi anh -> URL doi -> trinh duyet tai anh moi thay vi dung anh cu trong cache
    public static String thumbnailUrl(Course course) {
        String fileName = course.getThumbnailFileName();
        if (fileName == null) {
            return null;
        }
        return "/api/courses/" + course.getId() + "/thumbnail?v=" + fileName;
    }

    // DB luu "muc 1\nmuc 2" -> API tra ["muc 1", "muc 2"]. Frontend khong can biet cach luu.
    private static List<String> splitLines(String text) {
        if (text == null || text.isBlank()) {
            return List.of();
        }
        return Arrays.stream(text.split("\n")).toList();
    }

    public String getCategory() {
        return category;
    }

    public String getCategoryLabel() {
        return categoryLabel;
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getSubtitle() {
        return subtitle;
    }

    public String getDescription() {
        return description;
    }

    public List<String> getLearningOutcomes() {
        return learningOutcomes;
    }

    public List<String> getRequirements() {
        return requirements;
    }

    public List<String> getTargetAudience() {
        return targetAudience;
    }

    public String getThumbnailUrl() {
        return thumbnailUrl;
    }

    public double getPrice() {
        return price;
    }

    public Long getInstructorId() {
        return instructorId;
    }

    public String getInstructorName() {
        return instructorName;
    }

    public String getInstructorAvatarUrl() {
        return instructorAvatarUrl;
    }

    public String getInstructorBio() {
        return instructorBio;
    }

    public CourseStatus getStatus() {
        return status;
    }

    public String getRejectionReason() {
        return rejectionReason;
    }

    public Instant getSubmittedAt() {
        return submittedAt;
    }

    public CourseStats getStats() {
        return stats;
    }
}
