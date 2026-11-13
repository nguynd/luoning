package com.yuddy.luoning.controller;

import com.yuddy.luoning.dto.ExamAttemptResponse;
import com.yuddy.luoning.entity.ExamType;
import com.yuddy.luoning.security.CurrentUser;
import com.yuddy.luoning.service.ExamAttemptService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// Hoc vien lam bai: /api/courses/6/exams/MIDTERM/attempts
@RestController
@RequestMapping("/api/courses/{courseId}/exams/{examType}/attempts")
public class ExamAttemptController {

    private final ExamAttemptService examAttemptService;

    public ExamAttemptController(ExamAttemptService examAttemptService) {
        this.examAttemptService = examAttemptService;
    }

    // Bat dau thi, hoac vao lai luot dang lam do
    @PostMapping
    public ExamAttemptResponse startExam(@PathVariable Long courseId, @PathVariable ExamType examType,
            @AuthenticationPrincipal Jwt jwt) {
        return examAttemptService.startExam(courseId, examType, CurrentUser.id(jwt));
    }
}
