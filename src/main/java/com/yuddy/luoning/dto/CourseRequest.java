package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.Category;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.util.List;

public class CourseRequest {

    @NotBlank
    @Size(max = 100)
    private String title;

    @Size(max = 200)
    private String subtitle;

    @Size(max = 2000)
    private String description;

    // Moi danh sach toi da 20 muc, moi muc toi da 200 ky tu.
    // null = khong gui truong nay -> khi sua thi giu nguyen gia tri cu
    @Size(max = 20)
    private List<@Size(max = 200) String> learningOutcomes;

    @Size(max = 20)
    private List<@Size(max = 200) String> requirements;

    @Size(max = 20)
    private List<@Size(max = 200) String> targetAudience;

    @PositiveOrZero
    private double price;

    // Gui chuoi ten enum, vd "IT". Gia tri la (vd "ABC") -> Jackson khong doc duoc -> 400.
    // null: tao moi -> OTHER, sua -> giu nguyen
    private Category category;

    public CourseRequest() {
    }

    public Category getCategory() {
        return category;
    }

    public void setCategory(Category category) {
        this.category = category;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getSubtitle() {
        return subtitle;
    }

    public void setSubtitle(String subtitle) {
        this.subtitle = subtitle;
    }

    public List<String> getLearningOutcomes() {
        return learningOutcomes;
    }

    public void setLearningOutcomes(List<String> learningOutcomes) {
        this.learningOutcomes = learningOutcomes;
    }

    public List<String> getRequirements() {
        return requirements;
    }

    public void setRequirements(List<String> requirements) {
        this.requirements = requirements;
    }

    public List<String> getTargetAudience() {
        return targetAudience;
    }

    public void setTargetAudience(List<String> targetAudience) {
        this.targetAudience = targetAudience;
    }

    public double getPrice() {
        return price;
    }

    public void setPrice(double price) {
        this.price = price;
    }
}