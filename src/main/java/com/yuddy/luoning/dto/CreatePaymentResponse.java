package com.yuddy.luoning.dto;

// Frontend nhan paymentUrl roi chuyen trinh duyet sang trang VNPay: window.location.href = paymentUrl
public record CreatePaymentResponse(Long paymentId, String paymentUrl) {
}
