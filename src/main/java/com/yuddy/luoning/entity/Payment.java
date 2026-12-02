package com.yuddy.luoning.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.Instant;

// 1 lan thanh toan khoa hoc qua VNPay. Moi lan bam "Mua" tao 1 dong moi (PENDING).
// amount = gia LUC TAO DON: IPN doi chieu voi so nay, khong voi gia khoa hien tai (cau 147)
@Entity
@Table(name = "payments", indexes = @Index(name = "idx_payments_user", columnList = "user_id, created_at"))
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Ma giao dich gui VNPay (vnp_TxnRef): duy nhat, VNPay tra lai trong IPN de tim dung don
    @Column(nullable = false, unique = true, length = 32)
    private String txnRef;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id")
    private Course course;

    @Column(nullable = false)
    private long amount; // VND (VNPay nhan amount * 100)

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PaymentStatus status = PaymentStatus.PENDING;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    private Instant paidAt;

    // Thong tin VNPay tra ve trong IPN (de doi soat / tra cuu khi khieu nai)
    @Column(length = 20)
    private String vnpTransactionNo;

    @Column(length = 20)
    private String bankCode;

    @Column(length = 4)
    private String responseCode;

    public Payment() {
    }

    public Payment(String txnRef, User user, Course course, long amount) {
        this.txnRef = txnRef;
        this.user = user;
        this.course = course;
        this.amount = amount;
    }

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }

    public void markPaid(String transactionNo, String bankCode, String responseCode) {
        this.status = PaymentStatus.PAID;
        this.paidAt = Instant.now();
        this.vnpTransactionNo = transactionNo;
        this.bankCode = bankCode;
        this.responseCode = responseCode;
    }

    public void markFailed(String responseCode) {
        this.status = PaymentStatus.FAILED;
        this.responseCode = responseCode;
    }

    public Long getId() {
        return id;
    }

    public String getTxnRef() {
        return txnRef;
    }

    public User getUser() {
        return user;
    }

    public Course getCourse() {
        return course;
    }

    public long getAmount() {
        return amount;
    }

    public PaymentStatus getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getPaidAt() {
        return paidAt;
    }

    public String getVnpTransactionNo() {
        return vnpTransactionNo;
    }

    public String getBankCode() {
        return bankCode;
    }

    public String getResponseCode() {
        return responseCode;
    }
}
