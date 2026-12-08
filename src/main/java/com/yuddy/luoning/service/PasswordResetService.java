package com.yuddy.luoning.service;

import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import com.yuddy.luoning.dto.ForgotPasswordRequest;
import com.yuddy.luoning.dto.ResetPasswordRequest;
import com.yuddy.luoning.entity.PasswordResetCode;
import com.yuddy.luoning.entity.User;
import com.yuddy.luoning.exception.ApiException;
import com.yuddy.luoning.repository.PasswordResetCodeRepository;
import com.yuddy.luoning.repository.UserRepository;

// Quen mat khau (A3): xin ma 6 so qua email -> nhap ma + mat khau moi.
// Nguyen tac an toan:
// 1. Tra loi GIONG NHAU du email co ton tai hay khong (khong cho do email nao da dang ky)
// 2. Mat khau cu VAN DUNG duoc cho toi khi dat lai xong (ke xau bam "quen mat khau" khong khoa duoc ai)
// 3. Ma chi luu dang HMAC, het han 15 phut, sai 5 lan la huy, chi ma moi nhat co hieu luc
// 4. Gioi han gui: 1 ma / 60 giay, 5 ma / gio cho moi tai khoan (chong spam hop thu nguoi khac)
@Service
public class PasswordResetService {

    private static final Logger log = LoggerFactory.getLogger(PasswordResetService.class);
    private static final String INVALID_CODE = "Ma xac nhan khong dung hoac da het han";

    private final UserRepository userRepository;
    private final PasswordResetCodeRepository codeRepository;
    private final PasswordEncoder passwordEncoder;
    private final MailService mailService;
    private final SecureRandom random = new SecureRandom();
    private final byte[] hmacKey;
    private final Duration codeTtl;
    private final int maxAttempts;
    private final Duration resendCooldown;
    private final int maxCodesPerHour;

    public PasswordResetService(UserRepository userRepository, PasswordResetCodeRepository codeRepository,
            PasswordEncoder passwordEncoder, MailService mailService,
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.password-reset.code-ttl-minutes:15}") long codeTtlMinutes,
            @Value("${app.password-reset.max-attempts:5}") int maxAttempts,
            @Value("${app.password-reset.resend-cooldown-seconds:60}") long resendCooldownSeconds,
            @Value("${app.password-reset.max-codes-per-hour:5}") int maxCodesPerHour) {
        this.userRepository = userRepository;
        this.codeRepository = codeRepository;
        this.passwordEncoder = passwordEncoder;
        this.mailService = mailService;
        // Dung chung bi mat cua JWT nhung them "nhan" rieng -> khoa HMAC khac han khoa ky token
        this.hmacKey = ("password-reset:" + secret).getBytes(StandardCharsets.UTF_8);
        this.codeTtl = Duration.ofMinutes(codeTtlMinutes);
        this.maxAttempts = maxAttempts;
        this.resendCooldown = Duration.ofSeconds(resendCooldownSeconds);
        this.maxCodesPerHour = maxCodesPerHour;
    }

    // Luon "thanh cong" voi nguoi goi: khong co tai khoan / bi khoa / gui qua nhanh -> lang lang bo qua
    @Transactional
    public void requestCode(ForgotPasswordRequest request) {
        String email = request.email().trim().toLowerCase();
        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null || user.isLocked()) {
            return;
        }
        Instant now = Instant.now();
        boolean tooSoon = codeRepository.findFirstByUserIdOrderByCreatedAtDescIdDesc(user.getId())
                .map(last -> last.getCreatedAt().isAfter(now.minus(resendCooldown)))
                .orElse(false);
        if (tooSoon || codeRepository.countByUserIdAndCreatedAtAfter(user.getId(), now.minus(Duration.ofHours(1)))
                >= maxCodesPerHour) {
            log.info("Bo qua yeu cau ma dat lai mat khau cua user {}: gui qua nhanh / qua nhieu", user.getId());
            return;
        }

        // SecureRandom (khong phai Random): so ngau nhien khong doan truoc duoc. %06d giu so 0 dau ("004215")
        String code = "%06d".formatted(random.nextInt(1_000_000));
        codeRepository.save(new PasswordResetCode(user, hash(user.getId(), code), now.plus(codeTtl)));

        // Chi gui mail khi DB da luu ma thanh cong (rollback -> khong gui ma "ma" khong ton tai)
        String to = user.getEmail();
        String name = user.getFullName();
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                mailService.sendPasswordResetCode(to, name, code, codeTtl.toMinutes());
            }
        });
    }

    // noRollbackFor: nhap SAI thi van phai LUU lan dem sai (attempts++) roi moi bao loi.
    // Mac dinh exception lam rollback ca transaction -> attempts khong bao gio tang -> do ma vo han
    @Transactional(noRollbackFor = ApiException.class)
    public void resetPassword(ResetPasswordRequest request) {
        String email = request.email().trim().toLowerCase();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> ApiException.badRequest(INVALID_CODE));
        PasswordResetCode resetCode = codeRepository.findFirstByUserIdOrderByCreatedAtDescIdDesc(user.getId())
                .filter(c -> !c.isUsed() && c.getExpiresAt().isAfter(Instant.now()))
                .orElseThrow(() -> ApiException.badRequest(INVALID_CODE));

        // So sanh thoi gian hang so (MessageDigest.isEqual): khong lo "dung bao nhieu ky tu dau" qua thoi gian
        byte[] expected = resetCode.getCodeHash().getBytes(StandardCharsets.UTF_8);
        byte[] actual = hash(user.getId(), request.code()).getBytes(StandardCharsets.UTF_8);
        if (!MessageDigest.isEqual(expected, actual)) {
            resetCode.recordFailedAttempt(maxAttempts);
            throw ApiException.badRequest(resetCode.isUsed()
                    ? "Nhap sai qua nhieu lan, vui long xin ma moi"
                    : INVALID_CODE);
        }

        resetCode.markUsed();
        user.setPassword(passwordEncoder.encode(request.newPassword()));
        // Giong doi mat khau (A2): moi phien dang nhap cu bi dang xuat (vd ke xau dang dung tai khoan)
        user.setPasswordChangedAt(Instant.now());
    }

    // HMAC(khoa server, userId + ma): lo DB thi van khong tinh nguoc / thu 1 trieu ma duoc vi thieu khoa.
    // Gan userId: cung ma "123456" cua 2 nguoi cho ra 2 gia tri khac nhau
    private String hash(Long userId, String code) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(hmacKey, "HmacSHA256"));
            byte[] digest = mac.doFinal((userId + ":" + code).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException | InvalidKeyException e) {
            throw new IllegalStateException("Khong tao duoc HMAC", e);
        }
    }

    // 3h15 sang moi ngay (lech 15 phut voi don thong bao): xoa ma cu hon 1 ngay
    @Scheduled(cron = "0 15 3 * * *", zone = "Asia/Ho_Chi_Minh")
    @Transactional
    public void cleanUp() {
        int deleted = codeRepository.deleteCreatedBefore(Instant.now().minus(Duration.ofDays(1)));
        if (deleted > 0) {
            log.info("Xoa {} ma dat lai mat khau cu", deleted);
        }
    }
}
