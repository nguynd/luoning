package com.yuddy.luoning.controller;

import com.yuddy.luoning.dto.CourseReviewRequest;
import com.yuddy.luoning.dto.CourseReviewResponse;
import com.yuddy.luoning.dto.PageResponse;
import com.yuddy.luoning.dto.ReviewSummaryResponse;
import com.yuddy.luoning.security.CurrentUser;
import com.yuddy.luoning.service.CourseReviewService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/courses/{courseId}/reviews")
public class CourseReviewController {

    private final CourseReviewService reviewService;

    public CourseReviewController(CourseReviewService reviewService) {
        this.reviewService = reviewService;
    }

    // Cong khai: GET /api/courses/11/reviews?page=0&size=10
    @GetMapping
    public PageResponse<CourseReviewResponse> getReviews(@PathVariable Long courseId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal Jwt jwt) {
        return reviewService.getReviews(courseId, page, size, CurrentUser.idOrNull(jwt));
    }

    // Cong khai: diem trung binh + phan bo sao
    @GetMapping("/summary")
    public ReviewSummaryResponse getSummary(@PathVariable Long courseId, @AuthenticationPrincipal Jwt jwt) {
        return reviewService.getSummary(courseId, CurrentUser.idOrNull(jwt));
    }

    // Danh gia cua minh: 200 + noi dung, chua danh gia -> 204 (khong phai loi)
    @GetMapping("/me")
    public ResponseEntity<CourseReviewResponse> getMyReview(@PathVariable Long courseId,
            @AuthenticationPrincipal Jwt jwt) {
        return reviewService.getMyReview(courseId, CurrentUser.id(jwt))
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.noContent().build());
    }

    // Tao moi hoac sua (PUT vi lam bao nhieu lan cung chi 1 danh gia - luy dang)
    @PutMapping("/me")
    public CourseReviewResponse saveMyReview(@PathVariable Long courseId,
            @Valid @RequestBody CourseReviewRequest request, @AuthenticationPrincipal Jwt jwt) {
        return reviewService.saveMyReview(courseId, request, CurrentUser.id(jwt));
    }

    @DeleteMapping("/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteMyReview(@PathVariable Long courseId, @AuthenticationPrincipal Jwt jwt) {
        reviewService.deleteMyReview(courseId, CurrentUser.id(jwt));
    }
}
