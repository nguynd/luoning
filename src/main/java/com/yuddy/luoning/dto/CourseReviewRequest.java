package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.CourseReview;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

// { "rating": 5, "comment": "Khoa hoc rat hay" }; comment co the bo trong (chi cham sao)
public record CourseReviewRequest(
        @Min(value = 1, message = "Đánh giá từ 1 đến 5 sao") @Max(value = 5, message = "Đánh giá từ 1 đến 5 sao") int rating,
        @Size(max = CourseReview.MAX_COMMENT_LENGTH, message = "Nhận xét tối đa 1000 ký tự") String comment) {
}
