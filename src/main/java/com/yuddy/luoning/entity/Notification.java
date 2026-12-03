package com.yuddy.luoning.entity;

import java.time.Instant;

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

// 1 thong bao chuong cho 1 NGUOI NHAN (N1). Dang ca lop 50 hoc vien -> 50 dong ("fan-out luc ghi"):
// ghi nhieu hon 1 chut, nhung doc rat nhanh (chi loc theo recipient_id, khong JOIN enrollment luc doc).
// - message: cau hien thi, ghep san luc tao (ten khoa, tieu de...) -> doc khong phai JOIN them bang nao
// - link: duong dan FE khi bam vao (vd /courses/11/learn?tab=qna&question=2)
// - groupCount: so su kien da GOP vao dong nay (chi NEW_ENROLLMENT: "3 hoc vien moi dang ky...")
// - occurredAt: lan cuoi co su kien (gop them -> cap nhat lai, dong nhay len dau danh sach)
// Index (recipient_id, occurred_at): danh sach moi nhat cua 1 nguoi; (recipient_id, is_read): dem chua doc
@Entity
@Table(name = "notifications", indexes = {
        @Index(name = "idx_notifications_recipient_time", columnList = "recipient_id, occurred_at"),
        @Index(name = "idx_notifications_recipient_read", columnList = "recipient_id, is_read") })
public class Notification {

    public static final int MAX_MESSAGE_LENGTH = 500;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "recipient_id")
    private User recipient;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private NotificationType type;

    // Khoa lien quan: dung de GOP (tim dong chua doc cung khoa) va xoa khi xoa khoa
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "course_id")
    private Course course;

    @Column(nullable = false, length = MAX_MESSAGE_LENGTH)
    private String message;

    @Column(nullable = false, length = 500)
    private String link;

    @Column(nullable = false)
    private int groupCount = 1;

    // Ten cot is_read (khong dat "read"): tranh trung tu khoa / ten ham cua 1 so CSDL
    @Column(name = "is_read", nullable = false)
    private boolean read;

    @Column(nullable = false)
    private Instant occurredAt;

    public Notification() {
    }

    public Notification(User recipient, NotificationType type, Course course, String message, String link) {
        this.recipient = recipient;
        this.type = type;
        this.course = course;
        this.message = truncate(message);
        this.link = link;
    }

    @PrePersist
    void onCreate() {
        if (occurredAt == null) {
            occurredAt = Instant.now();
        }
    }

    // Gop them 1 su kien vao dong chua doc: doi cau chu, tang dem, day thoi gian len "bay gio"
    public void merge(String newMessage) {
        groupCount++;
        message = truncate(newMessage);
        occurredAt = Instant.now();
    }

    // Tieu de cau hoi / cap nhat co the dai 200 ky tu + ten khoa -> cat cho vua cot
    private static String truncate(String text) {
        return text.length() <= MAX_MESSAGE_LENGTH ? text : text.substring(0, MAX_MESSAGE_LENGTH - 1) + "…";
    }

    public Long getId() {
        return id;
    }

    public User getRecipient() {
        return recipient;
    }

    public NotificationType getType() {
        return type;
    }

    public Course getCourse() {
        return course;
    }

    public String getMessage() {
        return message;
    }

    public String getLink() {
        return link;
    }

    public int getGroupCount() {
        return groupCount;
    }

    public boolean isRead() {
        return read;
    }

    public void setRead(boolean read) {
        this.read = read;
    }

    public Instant getOccurredAt() {
        return occurredAt;
    }
}
