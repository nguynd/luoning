package com.yuddy.luoning.controller;

import com.yuddy.luoning.dto.AuthResponse;
import com.yuddy.luoning.dto.ForgotPasswordRequest;
import com.yuddy.luoning.dto.LoginRequest;
import com.yuddy.luoning.dto.RegisterRequest;
import com.yuddy.luoning.dto.ResetPasswordRequest;
import com.yuddy.luoning.service.AuthService;
import com.yuddy.luoning.service.PasswordResetService;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final PasswordResetService passwordResetService;

    public AuthController(AuthService authService, PasswordResetService passwordResetService) {
        this.authService = authService;
        this.passwordResetService = passwordResetService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    // Quen mat khau (A3). Luon tra cung 1 cau, du email co dang ky hay khong
    @PostMapping("/forgot-password")
    public Map<String, String> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        passwordResetService.requestCode(request);
        return Map.of("message", "Nếu email đã đăng ký, mã xác nhận đã được gửi. Vui lòng kiểm tra hộp thư");
    }

    @PostMapping("/reset-password")
    public Map<String, String> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        passwordResetService.resetPassword(request);
        return Map.of("message", "Đặt lại mật khẩu thành công, vui lòng đăng nhập");
    }
}
