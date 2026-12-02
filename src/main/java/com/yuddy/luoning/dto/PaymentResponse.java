package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.Payment;
import com.yuddy.luoning.entity.PaymentStatus;

import java.time.Instant;

// Trang ket qua hoi server don nay da PAID chua (khong tin tham so tren URL tra ve - cau 146)
public record PaymentResponse(
        Long id,
        Long courseId,
        String courseTitle,
        long amount,
        PaymentStatus status,
        Instant createdAt,
        Instant paidAt) {

    public PaymentResponse(Payment p) {
        this(p.getId(), p.getCourse().getId(), p.getCourse().getTitle(), p.getAmount(), p.getStatus(),
                p.getCreatedAt(), p.getPaidAt());
    }
}
