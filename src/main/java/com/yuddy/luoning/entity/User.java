package com.yuddy.luoning.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import org.hibernate.annotations.ColumnDefault;

import java.time.Instant;
import java.time.LocalDate;

// "user" la tu khoa trong PostgreSQL nen dat ten bang la "users"
@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    @Column(nullable = false)
    private String fullName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    // Bang users da co du lieu, nen can gia tri mac dinh de them cot NOT NULL
    @ColumnDefault("false")
    @Column(nullable = false)
    private boolean locked = false;

    // Lan doi mat khau gan nhat (null = chua doi lan nao). Token cap TRUOC moc nay bi tu choi
    // (LockedUserCheckingConverter) -> doi mat khau la dang xuat moi phien cu (vd may o phong lab)
    private Instant passwordChangedAt;

    // Ho so (P1). Ca 2 cot nullable: bang users da co du lieu (ddl-auto update khong them duoc cot NOT NULL)
    // Ngay sinh: khong bat buoc, CHI chu tai khoan + admin thay (du lieu ca nhan -> thu thap toi thieu)
    private LocalDate dateOfBirth;

    // Ten file anh dai dien trong uploads/images (null = chua co -> FE hien chu cai dau)
    private String avatarFileName;

    // Gioi thieu ngan cua GIANG VIEN (hien o trang khoa hoc, giong Udemy). Hoc vien/admin: luon null
    @Column(length = 1000)
    private String bio;

    // Lan cuoi dung app (dang nhap / goi API co token). Ghi toi da 5 phut 1 lan (LockedUserCheckingConverter)
    // -> dashboard admin dem "nguoi dung hoat dong 24h" ma khong ghi DB o moi request
    private Instant lastActiveAt;

    public User() {
    }

    public User(String email, String password, String fullName, Role role) {
        this.email = email;
        this.password = password;
        this.fullName = fullName;
        this.role = role;
    }

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getPassword() {
        return password;
    }

    public String getFullName() {
        return fullName;
    }

    public Role getRole() {
        return role;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public boolean isLocked() {
        return locked;
    }

    public void setLocked(boolean locked) {
        this.locked = locked;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public void setRole(Role role) {
        this.role = role;
    }

    public Instant getPasswordChangedAt() {
        return passwordChangedAt;
    }

    public void setPasswordChangedAt(Instant passwordChangedAt) {
        this.passwordChangedAt = passwordChangedAt;
    }

    public LocalDate getDateOfBirth() {
        return dateOfBirth;
    }

    public void setDateOfBirth(LocalDate dateOfBirth) {
        this.dateOfBirth = dateOfBirth;
    }

    public String getAvatarFileName() {
        return avatarFileName;
    }

    public void setAvatarFileName(String avatarFileName) {
        this.avatarFileName = avatarFileName;
    }

    public Instant getLastActiveAt() {
        return lastActiveAt;
    }

    public String getBio() {
        return bio;
    }

    public void setBio(String bio) {
        this.bio = bio;
    }
}
