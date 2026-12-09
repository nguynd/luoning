package com.yuddy.luoning.service;

import com.yuddy.luoning.dto.CourseReviewRequest;
import com.yuddy.luoning.dto.CourseReviewResponse;
import com.yuddy.luoning.dto.PageResponse;
import com.yuddy.luoning.dto.ReviewSummaryResponse;
import com.yuddy.luoning.entity.Course;
import com.yuddy.luoning.entity.CourseReview;
import com.yuddy.luoning.exception.ApiException;
import com.yuddy.luoning.repository.CourseReviewRepository;
import com.yuddy.luoning.repository.EnrollmentRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

// Danh gia khoa hoc (R1): hoc vien da dang ky cham 1-5 sao + nhan xet; ai cung xem duoc
@Service
public class CourseReviewService {

    private final CourseReviewRepository reviewRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseService courseService;
    private final UserService userService;

    public CourseReviewService(CourseReviewRepository reviewRepository,
            EnrollmentRepository enrollmentRepository,
            CourseService courseService,
            UserService userService) {
        this.reviewRepository = reviewRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.courseService = courseService;
        this.userService = userService;
    }

    // ---------- Cong khai (khach cung xem duoc, giong trang khoa hoc) ----------

    @Transactional(readOnly = true)
    public PageResponse<CourseReviewResponse> getReviews(Long courseId, int page, int size, Long viewerId) {
        courseService.findVisibleCourse(courseId, viewerId); // khoa nhap / khong ton tai -> 404
        // Sap theo lan sua gan nhat: danh gia vua cap nhat len dau
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, 50),
                Sort.by(Sort.Direction.DESC, "updatedAt").and(Sort.by(Sort.Direction.DESC, "id")));
        return new PageResponse<>(reviewRepository.findByCourseId(courseId, pageable).map(CourseReviewResponse::new));
    }

    @Transactional(readOnly = true)
    public ReviewSummaryResponse getSummary(Long courseId, Long viewerId) {
        courseService.findVisibleCourse(courseId, viewerId);
        long[] counts = new long[5];
        long total = 0;
        long sum = 0;
        for (Object[] row : reviewRepository.countByRating(courseId)) {
            int rating = ((Number) row[0]).intValue();
            long count = ((Number) row[1]).longValue();
            counts[rating - 1] = count;
            total += count;
            sum += rating * count;
        }
        // 4.666 -> 4.7: lam tron 1 chu so giong Udemy. Chua ai danh gia -> 0
        double average = total == 0 ? 0 : Math.round(sum * 10.0 / total) / 10.0;
        return new ReviewSummaryResponse(average, total, counts);
    }

    // ---------- Danh gia cua chinh minh (hoc vien da dang ky) ----------

    @Transactional(readOnly = true)
    public Optional<CourseReviewResponse> getMyReview(Long courseId, Long userId) {
        return reviewRepository.findByCourseIdAndUserId(courseId, userId).map(CourseReviewResponse::new);
    }

    // Upsert: chua co thi tao, co roi thi sua -> moi hoc vien dung 1 danh gia / khoa
    @Transactional
    public CourseReviewResponse saveMyReview(Long courseId, CourseReviewRequest request, Long userId) {
        Course course = courseService.findCourse(courseId);
        // Chi nguoi da hoc moi duoc danh gia: chan danh gia ao / giang vien tu cham khoa minh
        if (!enrollmentRepository.existsByUserIdAndCourseId(userId, courseId)) {
            throw ApiException.forbidden("Bạn cần đăng ký khóa học trước khi đánh giá");
        }
        CourseReview review = reviewRepository.findByCourseIdAndUserId(courseId, userId)
                .orElseGet(() -> new CourseReview(course, userService.getById(userId)));
        review.setRating(request.rating());
        // "   " -> null: khong luu nhan xet rong
        String comment = request.comment() == null ? null : request.comment().trim();
        review.setComment(comment == null || comment.isEmpty() ? null : comment);
        return new CourseReviewResponse(reviewRepository.save(review));
    }

    @Transactional
    public void deleteMyReview(Long courseId, Long userId) {
        CourseReview review = reviewRepository.findByCourseIdAndUserId(courseId, userId)
                .orElseThrow(() -> ApiException.notFound("Bạn chưa đánh giá khóa học này"));
        reviewRepository.delete(review);
    }
}
