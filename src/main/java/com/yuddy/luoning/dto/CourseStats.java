package com.yuddy.luoning.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public record CourseStats(long lessonCount, long totalDurationSeconds, long studentCount) {

    public static final CourseStats EMPTY = new CourseStats(0, 0, 0);

    @JsonProperty
    public double totalHours() {
        return Math.round(totalDurationSeconds / 3600.0 * 10.0) / 10.0;
    }
}
