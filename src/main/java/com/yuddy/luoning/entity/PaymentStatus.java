package com.yuddy.luoning.entity;

// PENDING -> PAID (IPN bao thanh cong) hoac FAILED (IPN bao that bai / khach huy). Chi di 1 chieu.
public enum PaymentStatus {
    PENDING, // da tao link, khach dang (hoac chua) thanh toan
    PAID, // VNPay xac nhan qua IPN -> da tao enrollment
    FAILED // VNPay bao that bai: huy, sai OTP, khong du tien...
}
