package com.yuddy.luoning.controller;

import com.yuddy.luoning.dto.CourseAnswerRequest;
import com.yuddy.luoning.dto.CourseAnswerResponse;
import com.yuddy.luoning.dto.CourseQuestionDetailResponse;
import com.yuddy.luoning.dto.CourseQuestionRequest;
import com.yuddy.luoning.dto.CourseQuestionResponse;
import com.yuddy.luoning.dto.PageResponse;
import com.yuddy.luoning.dto.QuestionResolvedRequest;
import com.yuddy.luoning.security.CurrentUser;
import com.yuddy.luoning.service.CourseQuestionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
// Duong dan /qna (KHONG phai /questions): /api/courses/*/questions da la NGAN HANG CAU HOI THI (chi giang vien)
@RequestMapping("/api/courses/{courseId}/qna")
public class CourseQuestionController {

    private final CourseQuestionService questionService;

    public CourseQuestionController(CourseQuestionService questionService) {
        this.questionService = questionService;
    }

    // GET /api/courses/11/qna?lessonId=19&q=jwt&status=unanswered&page=0&size=10
    @GetMapping
    public PageResponse<CourseQuestionResponse> getQuestions(@PathVariable Long courseId,
            @RequestParam(required = false) Long lessonId,
            @RequestParam(name = "q", required = false) String keyword,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal Jwt jwt) {
        return questionService.getQuestions(courseId, lessonId, keyword, status, page, size, CurrentUser.idOrNull(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CourseQuestionResponse askQuestion(@PathVariable Long courseId,
            @Valid @RequestBody CourseQuestionRequest request, @AuthenticationPrincipal Jwt jwt) {
        return questionService.askQuestion(courseId, request, CurrentUser.id(jwt));
    }

    @GetMapping("/{questionId}")
    public CourseQuestionDetailResponse getQuestion(@PathVariable Long courseId, @PathVariable Long questionId,
            @AuthenticationPrincipal Jwt jwt) {
        return questionService.getQuestion(courseId, questionId, CurrentUser.idOrNull(jwt));
    }

    @PostMapping("/{questionId}/answers")
    @ResponseStatus(HttpStatus.CREATED)
    public CourseAnswerResponse answer(@PathVariable Long courseId, @PathVariable Long questionId,
            @Valid @RequestBody CourseAnswerRequest request, @AuthenticationPrincipal Jwt jwt) {
        return questionService.answer(courseId, questionId, request, CurrentUser.id(jwt));
    }

    // PUT {"resolved": true}: DAT trang thai (goi nhieu lan cung ket qua - luy dang), khong phai "dao trang thai"
    @PutMapping("/{questionId}/resolved")
    public CourseQuestionResponse setResolved(@PathVariable Long courseId, @PathVariable Long questionId,
            @Valid @RequestBody QuestionResolvedRequest request, @AuthenticationPrincipal Jwt jwt) {
        return questionService.setResolved(courseId, questionId, request.resolved(), CurrentUser.id(jwt));
    }

    @DeleteMapping("/{questionId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteQuestion(@PathVariable Long courseId, @PathVariable Long questionId,
            @AuthenticationPrincipal Jwt jwt) {
        questionService.deleteQuestion(courseId, questionId, CurrentUser.id(jwt));
    }

    @DeleteMapping("/{questionId}/answers/{answerId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAnswer(@PathVariable Long courseId, @PathVariable Long questionId, @PathVariable Long answerId,
            @AuthenticationPrincipal Jwt jwt) {
        questionService.deleteAnswer(courseId, questionId, answerId, CurrentUser.id(jwt));
    }
}
