package com.yuddy.luoning.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

// Tac vu ngam: giang vien quen bam "Ket thuc" thi he thong tu ket thuc buoi hoc qua gio
@Component
public class LiveSessionScheduler {

    private static final Logger log = LoggerFactory.getLogger(LiveSessionScheduler.class);

    private final LiveService liveService;

    public LiveSessionScheduler(LiveService liveService) {
        this.liveService = liveService;
    }

    // fixedDelay: lan sau chay SAU KHI lan truoc xong + 60s -> khong bao gio 2 lan chay chong nhau
    @Scheduled(fixedDelayString = "${app.live.auto-end-check-ms:60000}")
    public void endOverdueSessions() {
        int ended = liveService.endOverdueSessions();
        if (ended > 0) {
            log.info("Tu dong ket thuc {} buoi hoc qua gio", ended);
        }
    }
}
