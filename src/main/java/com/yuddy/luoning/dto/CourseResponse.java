package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.Course;
import com.yuddy.luoning.entity.CourseStatus;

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
    private final double price;
    private final Long instructorId;
    private final String instructorName;
    private final CourseStatus status;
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
        this.price = course.getPrice();
        this.instructorId = course.getInstructor().getId();
        this.instructorName = course.getInstructor().getFullName();
        this.status = course.getStatus();
        this.stats = stats;
    }

    // DB luu "muc 1\nmuc 2" -> API tra ["muc 1", "muc 2"]. Frontend khong can biet cach luu.
    private static List<String> splitLines(String text) {
        if (text == null || text.isBlank()) {
            return List.of();
        }
        return Arrays.stream(text.split("\n")).toList();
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

    public double getPrice() {
        return price;
    }

    public Long getInstructorId() {
        return instructorId;
    }

    public String getInstructorName() {
        return instructorName;
    }

    public CourseStatus getStatus() {
        return status;
    }

    public CourseStats getStats() {
        return stats;
    }
}
