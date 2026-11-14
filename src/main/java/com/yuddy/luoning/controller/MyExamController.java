package com.yuddy.luoning.controller;

import com.yuddy.luoning.dto.ExamOverviewResponse;
import com.yuddy.luoning.security.CurrentUser;
import com.yuddy.luoning.service.ExamAttemptService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class MyExamController {

    private final ExamAttemptService examAttemptService;

    public MyExamController(ExamAttemptService examAttemptService) {
        this.examAttemptService = examAttemptService;
    }

    // Hoc vien xem trang thai de giua ky + cuoi ky cua khoa: chua thi / dang lam / da nop + diem
    @GetMapping("/api/courses/{courseId}/exams")
    public List<ExamOverviewResponse> getMyExams(@PathVariable Long courseId, @AuthenticationPrincipal Jwt jwt) {
        return examAttemptService.getMyExams(courseId, CurrentUser.id(jwt));
    }
}
