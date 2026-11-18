package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.LessonProgress;

public record LessonProgressResponse(Long lessonId, int lastPositionSeconds, int watchedSeconds, boolean completed) {

    public LessonProgressResponse(LessonProgress progress) {
        this(progress.getLesson().getId(), progress.getLastPositionSeconds(),
                progress.getWatchedSeconds(), progress.isCompleted());
    }
}
