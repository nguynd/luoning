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
        Instant paidAt,
        // PENDING ma link VNPay da het han (khach mo trang VNPay roi bo di) -> khong the thanh toan nua.
        // TINH luc doc thay vi them trang thai EXPIRED vao enum: khoi sua CHECK constraint bang tay
        // (Hibernate tao CHECK cho cot enum - bay da gap voi courses_status_check)
        boolean expired) {

    public PaymentResponse(Payment p, Instant expiredBefore) {
        this(p.getId(), p.getCourse().getId(), p.getCourse().getTitle(), p.getAmount(), p.getStatus(),
                p.getCreatedAt(), p.getPaidAt(),
                p.getStatus() == PaymentStatus.PENDING && p.getCreatedAt().isBefore(expiredBefore));
    }
}
