package com.yuddy.luoning.service;

import java.time.Duration;
import java.time.Instant;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.yuddy.luoning.repository.NotificationRepository;

// Don thong bao cu cho bang notifications khong phinh mai (fan-out: dang 1 cap nhat cho lop 50 nguoi = 50 dong).
// Chinh sach (giong cac trang lon, KHONG xoa ngay sau khi doc - nguoi dung con muon xem lai "thong bao cu hon"):
// - Da doc va cu hon 30 ngay -> xoa
// - Moi thong bao (ke ca chua doc) cu hon 90 ngay -> xoa: qua 3 thang ma chua doc thi cung het gia tri
// Chay 3 gio sang moi ngay (gio Viet Nam): luc it nguoi dung nhat. Moc doi duoc trong application.yaml
@Component
public class NotificationCleanupScheduler {

    private static final Logger log = LoggerFactory.getLogger(NotificationCleanupScheduler.class);

    private final NotificationRepository notificationRepository;
    private final Duration readRetention;
    private final Duration maxRetention;

    public NotificationCleanupScheduler(NotificationRepository notificationRepository,
            @Value("${app.notifications.read-retention-days:30}") long readRetentionDays,
            @Value("${app.notifications.max-retention-days:90}") long maxRetentionDays) {
        this.notificationRepository = notificationRepository;
        this.readRetention = Duration.ofDays(readRetentionDays);
        this.maxRetention = Duration.ofDays(maxRetentionDays);
    }

    // cron: giay phut gio ngay thang thu -> "0 0 3 * * *" = 03:00:00 moi ngay
    @Scheduled(cron = "${app.notifications.cleanup-cron:0 0 3 * * *}", zone = "Asia/Ho_Chi_Minh")
    @Transactional
    public void cleanUp() {
        Instant now = Instant.now();
        int read = notificationRepository.deleteOlderThan(now.minus(readRetention), true);
        int all = notificationRepository.deleteOlderThan(now.minus(maxRetention), false);
        if (read + all > 0) {
            log.info("Don thong bao: xoa {} da doc (> {} ngay), {} qua han (> {} ngay)", read, readRetention.toDays(),
                    all, maxRetention.toDays());
        }
    }
}
