package com.yuddy.luoning.security;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.stereotype.Service;

import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

// Ky token vao phong LiveKit. Token LiveKit la JWT HS256 nen dung lai Nimbus,
// nhung voi SECRET RIENG cua LiveKit (khong phai JWT_SECRET dang nhap).
@Service
public class LiveKitTokenService {

    private static final Duration TTL = Duration.ofHours(6);

    private final JwtEncoder encoder; // encoder rieng, KHONG phai bean JwtEncoder cua dang nhap
    private final String apiKey;

    public LiveKitTokenService(@Value("${app.livekit.api-key}") String apiKey,
            @Value("${app.livekit.api-secret}") String apiSecret) {
        if (apiSecret.length() < 32) {
            // Bao loi ngay luc khoi dong, de khong phat hien muon khi dang livestream
            throw new IllegalStateException("app.livekit.api-secret phai dai it nhat 32 ky tu");
        }
        this.apiKey = apiKey;
        this.encoder = new NimbusJwtEncoder(new ImmutableSecret<>(
                new SecretKeySpec(apiSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256")));
    }

    // Token cho SPRING goi API quan tri LiveKit (khong phai de vao phong), song 1 phut.
    // roomCreate: xoa phong; roomAdmin (gioi han trong dung phong nay): gui du lieu vao phong.
    public String createAdminToken(String room) {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(apiKey)
                .subject("luoning-backend")
                .notBefore(now)
                .expiresAt(now.plus(Duration.ofMinutes(1)))
                .claim("video", Map.of("room", room, "roomCreate", true, "roomAdmin", true))
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }

    // canPublish = true: duoc phat camera, mic, chia se man hinh (giang vien)
    // canPublish = false: chi xem va gui du lieu (hoc vien)
    public String createToken(String identity, String name, String room, boolean canPublish) {
        // Cau truc claim "video" theo tai lieu LiveKit
        Map<String, Object> video = new LinkedHashMap<>();
        video.put("room", room);
        video.put("roomJoin", true);
        video.put("canSubscribe", true);
        // false: chat phai di qua Spring (kiem tra + luu DB); khong ai gui thang qua LiveKit duoc
        video.put("canPublishData", false);
        video.put("canPublish", canPublish);
        if (canPublish) {
            video.put("canPublishSources", List.of("camera", "microphone", "screen_share", "screen_share_audio"));
        }

        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(apiKey) // LiveKit dung "iss" de biet key nao -> secret nao de kiem chu ky
                .subject(identity) // dinh danh duy nhat trong phong
                .notBefore(now)
                .expiresAt(now.plus(TTL))
                .claim("name", name) // ten hien thi
                .claim("video", video)
                .build();

        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }
}
