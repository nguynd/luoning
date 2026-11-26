package com.yuddy.luoning.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.Duration;
import java.time.Instant;

// Mot buoi hoc truc tuyen; moi buoi mot phong LiveKit rieng ("session-{id}")
@Entity
@Table(name = "live_sessions")
public class LiveSession {

    // Tong thoi luong toi da (ca khi tao lan khi gia han); trung @Max cua LiveSessionRequest
    public static final int MAX_DURATION_MINUTES = 480;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id")
    private Course course;

    @Column(nullable = false, length = 200)
    private String title;

    // Gio du kien bat dau (de hoc vien biet lich); gio thuc te nam o startedAt
    @Column(nullable = false)
    private Instant scheduledAt;

    @Column(nullable = false)
    private int durationMinutes;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private LiveSessionStatus status = LiveSessionStatus.SCHEDULED;

    private Instant startedAt;
    private Instant endedAt;

    public LiveSession() {
    }

    public LiveSession(Course course, String title, Instant scheduledAt, int durationMinutes) {
        this.course = course;
        this.title = title;
        this.scheduledAt = scheduledAt;
        this.durationMinutes = durationMinutes;
    }

    public String getRoomName() {
        return "session-" + id;
    }

    // Thoi diem tu ket thuc = gio bat dau THUC TE + thoi luong + phan du (day lo gio)
    public Instant getAutoEndAt(Duration grace) {
        if (startedAt == null) {
            return null; // chua bat dau
        }
        return startedAt.plus(Duration.ofMinutes(durationMinutes)).plus(grace);
    }

    public boolean isOverdue(Instant now, Duration grace) {
        return status == LiveSessionStatus.LIVE && now.isAfter(getAutoEndAt(grace));
    }

    public void start() {
        status = LiveSessionStatus.LIVE;
        startedAt = Instant.now();
    }

    public void end() {
        status = LiveSessionStatus.ENDED;
        endedAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public Course getCourse() {
        return course;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public Instant getScheduledAt() {
        return scheduledAt;
    }

    public void setScheduledAt(Instant scheduledAt) {
        this.scheduledAt = scheduledAt;
    }

    public int getDurationMinutes() {
        return durationMinutes;
    }

    public void setDurationMinutes(int durationMinutes) {
        this.durationMinutes = durationMinutes;
    }

    public LiveSessionStatus getStatus() {
        return status;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public Instant getEndedAt() {
        return endedAt;
    }
}
