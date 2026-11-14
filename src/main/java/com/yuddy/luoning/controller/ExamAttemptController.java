package com.yuddy.luoning.controller;

import com.yuddy.luoning.dto.AnswerRequest;
import com.yuddy.luoning.dto.ExamAttemptResponse;
import com.yuddy.luoning.dto.ExamQuestionResponse;
import com.yuddy.luoning.dto.ExamResultResponse;
import com.yuddy.luoning.dto.ExamReviewResponse;
import com.yuddy.luoning.entity.ExamType;
import com.yuddy.luoning.security.CurrentUser;
import com.yuddy.luoning.service.ExamAttemptService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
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

    // questionId = id cau trong de (lay tu response bat dau thi). Body: { "selected": ["A", "C"] }
    @PutMapping("/answers/{questionId}")
    public ExamQuestionResponse saveAnswer(@PathVariable Long courseId, @PathVariable ExamType examType,
            @PathVariable Long questionId, @Valid @RequestBody AnswerRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return examAttemptService.saveAnswer(courseId, examType, questionId, request.selected(), CurrentUser.id(jwt));
    }

    @GetMapping("/result")
    public ExamReviewResponse getResult(@PathVariable Long courseId, @PathVariable ExamType examType,
            @AuthenticationPrincipal Jwt jwt) {
        return examAttemptService.getResult(courseId, examType, CurrentUser.id(jwt));
    }

    @PostMapping("/submit")
    public ExamResultResponse submit(@PathVariable Long courseId, @PathVariable ExamType examType,
            @AuthenticationPrincipal Jwt jwt) {
        return examAttemptService.submit(courseId, examType, CurrentUser.id(jwt));
    }
}
