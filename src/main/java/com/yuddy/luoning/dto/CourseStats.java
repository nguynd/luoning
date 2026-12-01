package com.yuddy.luoning.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

// averageRating: diem trung binh 1 chu so (0 = chua co danh gia), reviewCount: so danh gia
public record CourseStats(long lessonCount, long totalDurationSeconds, long studentCount,
        double averageRating, long reviewCount) {

    public static final CourseStats EMPTY = new CourseStats(0, 0, 0, 0, 0);

    @JsonProperty
    public double totalHours() {
        return Math.round(totalDurationSeconds / 3600.0 * 10.0) / 10.0;
    }
}
