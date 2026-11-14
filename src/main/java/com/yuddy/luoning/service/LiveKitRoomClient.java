package com.yuddy.luoning.service;

import com.yuddy.luoning.security.LiveKitTokenService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.Map;

// Goi API quan tri cua LiveKit (giao thuc Twirp: POST JSON toi /twirp/<service>/<method>)
@Service
public class LiveKitRoomClient {

    private static final Logger log = LoggerFactory.getLogger(LiveKitRoomClient.class);

    private final RestClient restClient;
    private final LiveKitTokenService liveKitTokenService;

    public LiveKitRoomClient(LiveKitTokenService liveKitTokenService,
            @Value("${app.livekit.api-url}") String apiUrl) {
        // RestClient: client HTTP dong bo cua Spring (thay cho RestTemplate cu)
        this.restClient = RestClient.builder().baseUrl(apiUrl).build();
        this.liveKitTokenService = liveKitTokenService;
    }

    // Xoa phong SAU KHI transaction commit: DB chua chac chan ENDED thi chua duoi ai ra
    public void deleteRoomAfterCommit(String room) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                deleteRoom(room);
            }
        });
    }

    // Xoa phong -> LiveKit ngat ket noi tat ca nguoi trong phong
    public void deleteRoom(String room) {
        try {
            restClient.post()
                    .uri("/twirp/livekit.RoomService/DeleteRoom")
                    .header("Authorization", "Bearer " + liveKitTokenService.createAdminToken(room))
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("room", room))
                    .retrieve()
                    .toBodilessEntity();
            log.info("Da dong phong LiveKit {}", room);
        } catch (HttpClientErrorException.NotFound e) {
            // Chua ai vao phong thi LiveKit chua tao phong -> khong co gi de xoa
            log.info("Phong LiveKit {} khong ton tai, bo qua", room);
        } catch (RestClientException e) {
            // Khong lam hong viec ket thuc buoi hoc: DB da ENDED nen khong ai lay duoc token moi.
            // Ghi log de biet ma xu ly (vi du LiveKit dang tat).
            log.warn("Khong dong duoc phong LiveKit {}: {}", room, e.getMessage());
        }
    }
}
