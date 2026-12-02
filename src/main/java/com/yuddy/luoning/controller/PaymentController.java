package com.yuddy.luoning.controller;

import com.yuddy.luoning.dto.CreatePaymentResponse;
import com.yuddy.luoning.dto.PaymentResponse;
import com.yuddy.luoning.security.CurrentUser;
import com.yuddy.luoning.service.PaymentService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    // Hoc vien bam "Mua": tao don PENDING + link sang VNPay
    @PostMapping("/api/courses/{courseId}/payments")
    @ResponseStatus(HttpStatus.CREATED)
    public CreatePaymentResponse createPayment(@PathVariable Long courseId, HttpServletRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return paymentService.createPayment(courseId, CurrentUser.id(jwt), clientIp(request));
    }

    // Trang ket qua hoi trang thai don (PENDING / PAID / FAILED)
    @GetMapping("/api/payments/{paymentId}")
    public PaymentResponse getPayment(@PathVariable Long paymentId, @AuthenticationPrincipal Jwt jwt) {
        return paymentService.getMyPayment(paymentId, CurrentUser.id(jwt));
    }

    // VNPay bat buoc gui IP nguoi mua. Qua proxy (ngrok, Nginx) thi IP that nam trong X-Forwarded-For.
    // Chay local tren IPv6 ("0:0:0:0:0:0:0:1") -> doi sang 127.0.0.1 cho chac
    private static String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        String ip = forwarded != null && !forwarded.isBlank() ? forwarded.split(",")[0].trim() : request.getRemoteAddr();
        return ip.contains(":") ? "127.0.0.1" : ip;
    }
}
