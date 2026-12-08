package com.yuddy.luoning.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

// Ma dat lai mat khau (A3). KHONG luu ma that: chi luu HMAC cua ma (lo DB cung khong doc duoc ma).
// Moi lan xin ma tao 1 dong moi; chi dong MOI NHAT cua user con dung duoc. Giu cac dong cu de dem "bao nhieu ma / gio"
@Entity
@Table(name = "password_reset_codes", indexes = @Index(columnList = "user_id, created_at"))
public class PasswordResetCode {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    // HMAC-SHA256 dang hex = 64 ky tu
    @Column(nullable = false, length = 64)
    private String codeHash;

    @Column(nullable = false)
    private Instant expiresAt;

    // So lan nhap sai: du max-attempts thi ma bi huy (chong do 6 so)
    @Column(nullable = false)
    private int attempts = 0;

    // true khi da dung de dat lai mat khau HOAC bi huy vi sai qua nhieu
    @Column(nullable = false)
    private boolean used = false;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    protected PasswordResetCode() {
    }

    public PasswordResetCode(User user, String codeHash, Instant expiresAt) {
        this.user = user;
        this.codeHash = codeHash;
        this.expiresAt = expiresAt;
    }

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public User getUser() {
        return user;
    }

    public String getCodeHash() {
        return codeHash;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public int getAttempts() {
        return attempts;
    }

    public boolean isUsed() {
        return used;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void recordFailedAttempt(int maxAttempts) {
        attempts++;
        if (attempts >= maxAttempts) {
            used = true;
        }
    }

    public void markUsed() {
        used = true;
    }
}
