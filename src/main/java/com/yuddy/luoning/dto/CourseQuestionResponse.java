package com.yuddy.luoning.dto;

import java.time.Instant;

import com.yuddy.luoning.entity.CourseQuestion;
import com.yuddy.luoning.entity.Lesson;

// 1 cau hoi trong danh sach Hoi dap. Chi lo ten nguoi hoi, khong lo email.
// lessonId / lessonOrderIndex / lessonTitle null = cau hoi chung -> FE hien "Bai giang so 3" hoac "Chung"
// authorIsInstructor: FE gan nhan "Giang vien" canh ten
public record CourseQuestionResponse(
        Long id,
        String title,
        String body,
        Long authorId,
        String authorName,
        String authorAvatarUrl,
        boolean authorIsInstructor,
        Long lessonId,
        Integer lessonOrderIndex,
        String lessonTitle,
        boolean resolved,
        int answerCount,
        Instant createdAt) {

    public CourseQuestionResponse(CourseQuestion q, Long instructorId) {
        this(q.getId(), q.getTitle(), q.getBody(), q.getAuthor().getId(), q.getAuthor().getFullName(),
                UserResponse.avatarUrl(q.getAuthor()), q.getAuthor().getId().equals(instructorId),
                lessonId(q.getLesson()), q.getLesson() == null ? null : q.getLesson().getOrderIndex(),
                q.getLesson() == null ? null : q.getLesson().getTitle(),
                q.isResolved(), q.getAnswerCount(), q.getCreatedAt());
    }

    private static Long lessonId(Lesson lesson) {
        return lesson == null ? null : lesson.getId();
    }
}
