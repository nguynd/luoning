package com.yuddy.luoning.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public class LessonRequest {

    @NotBlank
    @Size(max = 200)
    private String title;

    @Size(max = 255)
    private String videoUrl;

    // Chi dung cho bai co link ngoai (videoUrl). Bai upload mp4 -> server tu doc tu file, bo qua so nay
    @PositiveOrZero
    private Integer durationSeconds;

    // null = khong gui -> giu nguyen (giong cac truong moi cua CourseRequest)
    private Boolean preview;

    public LessonRequest() {
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getVideoUrl() {
        return videoUrl;
    }

    public void setVideoUrl(String videoUrl) {
        this.videoUrl = videoUrl;
    }

    public Boolean getPreview() {
        return preview;
    }

    public void setPreview(Boolean preview) {
        this.preview = preview;
    }

    public Integer getDurationSeconds() {
        return durationSeconds;
    }

    public void setDurationSeconds(Integer durationSeconds) {
        this.durationSeconds = durationSeconds;
    }
}
