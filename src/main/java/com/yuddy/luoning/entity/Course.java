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
import org.hibernate.annotations.ColumnDefault;

import java.time.Instant;

@Entity
@Table(name = "courses")
public class Course {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String title;

    // 1 cau gioi thieu ngan duoi tieu de (giong Udemy)
    @Column(length = 200)
    private String subtitle;

    @Column(length = 2000)
    private String description;

    // 3 danh sach luu dang TEXT, moi dong la 1 muc (xem CourseService.joinLines)
    @Column(columnDefinition = "text")
    private String learningOutcomes;

    @Column(columnDefinition = "text")
    private String requirements;

    @Column(columnDefinition = "text")
    private String targetAudience;

    private double price;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "instructor_id")
    private User instructor;

    // Ten file anh bia trong thu muc uploads/images (null = chua co anh)
    @Column(length = 64)
    private String thumbnailFileName;

    // Khoa cu trong DB nhan PUBLISHED (giu nguyen hanh vi), khoa moi tao la DRAFT
    @Enumerated(EnumType.STRING)
    @ColumnDefault("'PUBLISHED'")
    @Column(nullable = false, length = 20)
    private CourseStatus status = CourseStatus.DRAFT;

    // Khoa cu trong DB (truoc khi co cot nay) nhan OTHER
    @Enumerated(EnumType.STRING)
    @ColumnDefault("'OTHER'")
    @Column(nullable = false, length = 30)
    private Category category = Category.OTHER;

    // Ly do cua admin: tu choi duyet (khoa ve DRAFT) hoac go khoa vi pham (khoa ARCHIVED).
    // null = khong co van de. Gui duyet lai / duoc duyet thi xoa
    @Column(length = 500)
    private String rejectionReason;

    // Luc gui duyet: hang cho cua admin xep theo thu tu gui (ai gui truoc duyet truoc)
    private Instant submittedAt;

    public Course() {
    }

    public String getRejectionReason() {
        return rejectionReason;
    }

    public void setRejectionReason(String rejectionReason) {
        this.rejectionReason = rejectionReason;
    }

    public Instant getSubmittedAt() {
        return submittedAt;
    }

    public void setSubmittedAt(Instant submittedAt) {
        this.submittedAt = submittedAt;
    }

    public Category getCategory() {
        return category;
    }

    public void setCategory(Category category) {
        this.category = category;
    }

    public Course(String title, String description, double price, User instructor) {
        this.title = title;
        this.description = description;
        this.price = price;
        this.instructor = instructor;
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public double getPrice() {
        return price;
    }

    public User getInstructor() {
        return instructor;
    }

    public String getSubtitle() {
        return subtitle;
    }

    public void setSubtitle(String subtitle) {
        this.subtitle = subtitle;
    }

    public String getLearningOutcomes() {
        return learningOutcomes;
    }

    public void setLearningOutcomes(String learningOutcomes) {
        this.learningOutcomes = learningOutcomes;
    }

    public String getRequirements() {
        return requirements;
    }

    public void setRequirements(String requirements) {
        this.requirements = requirements;
    }

    public String getTargetAudience() {
        return targetAudience;
    }

    public void setTargetAudience(String targetAudience) {
        this.targetAudience = targetAudience;
    }

    public String getThumbnailFileName() {
        return thumbnailFileName;
    }

    public void setThumbnailFileName(String thumbnailFileName) {
        this.thumbnailFileName = thumbnailFileName;
    }

    public CourseStatus getStatus() {
        return status;
    }

    public void setStatus(CourseStatus status) {
        this.status = status;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public void setPrice(double price) {
        this.price = price;
    }

    public void setInstructor(User instructor) {
        this.instructor = instructor;
    }
}