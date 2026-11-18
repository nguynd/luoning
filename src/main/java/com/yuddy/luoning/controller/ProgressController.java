package com.yuddy.luoning.controller;

import com.yuddy.luoning.dto.CourseProgressResponse;
import com.yuddy.luoning.dto.LessonProgressResponse;
import com.yuddy.luoning.dto.ProgressRequest;
import com.yuddy.luoning.security.CurrentUser;
import com.yuddy.luoning.service.ProgressService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/courses/{courseId}")
public class ProgressController {

    private final ProgressService progressService;

    public ProgressController(ProgressService progressService) {
        this.progressService = progressService;
    }

    @GetMapping("/progress")
    public CourseProgressResponse getCourseProgress(@PathVariable Long courseId, @AuthenticationPrincipal Jwt jwt) {
        return progressService.getCourseProgress(courseId, CurrentUser.id(jwt));
    }

    // PUT: gui lai nhieu lan van cho cung 1 dong tien do (khong tao them dong moi)
    @PutMapping("/lessons/{lessonId}/progress")
    public LessonProgressResponse saveProgress(@PathVariable Long courseId,
            @PathVariable Long lessonId,
            @Valid @RequestBody ProgressRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return progressService.saveProgress(courseId, lessonId, CurrentUser.id(jwt), request);
    }
}
