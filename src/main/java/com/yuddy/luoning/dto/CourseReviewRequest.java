package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.CourseReview;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

// { "rating": 5, "comment": "Khoa hoc rat hay" }; comment co the bo trong (chi cham sao)
public record CourseReviewRequest(
        @Min(value = 1, message = "Danh gia tu 1 den 5 sao") @Max(value = 5, message = "Danh gia tu 1 den 5 sao") int rating,
        @Size(max = CourseReview.MAX_COMMENT_LENGTH, message = "Nhan xet toi da 1000 ky tu") String comment) {
}
