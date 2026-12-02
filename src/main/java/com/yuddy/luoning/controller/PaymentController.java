package com.yuddy.luoning.controller;

import com.yuddy.luoning.dto.CreatePaymentResponse;
import com.yuddy.luoning.dto.PageResponse;
import com.yuddy.luoning.dto.PaymentResponse;
import com.yuddy.luoning.security.CurrentUser;
import com.yuddy.luoning.service.PaymentService;
import com.yuddy.luoning.service.PaymentService.IpnResult;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class PaymentController {

    private static final Logger log = LoggerFactory.getLogger(PaymentController.class);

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

    // Lich su thanh toan cua chinh minh: GET /api/payments/me?page=0&size=20
    // (khai bao TRUOC /{paymentId} cho de doc; Spring van uu tien duong dan co dinh "me" hon bien)
    @GetMapping("/api/payments/me")
    public PageResponse<PaymentResponse> getMyPayments(@RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size, @AuthenticationPrincipal Jwt jwt) {
        return paymentService.getMyPayments(CurrentUser.id(jwt), page, size);
    }

    // Trang ket qua hoi trang thai don (PENDING / PAID / FAILED)
    @GetMapping("/api/payments/{paymentId}")
    public PaymentResponse getPayment(@PathVariable Long paymentId, @AuthenticationPrincipal Jwt jwt) {
        return paymentService.getMyPayment(paymentId, CurrentUser.id(jwt));
    }

    // VNPay goi (server -> server, qua ngrok khi dev): GET /api/payments/vnpay/ipn?vnp_Amount=...&vnp_SecureHash=...
    // Cong khai (khong co JWT) -> bao ve bang CHU KY, khong bang dang nhap.
    // LUON tra 200 + JSON {RspCode, Message}; loi bat ngo -> "99" de VNPay gui lai sau
    @GetMapping("/api/payments/vnpay/ipn")
    public Map<String, String> vnpayIpn(@RequestParam Map<String, String> params) {
        IpnResult result;
        try {
            result = paymentService.handleIpn(params);
        } catch (RuntimeException e) {
            log.error("Loi xu ly IPN, TxnRef={}", params.get("vnp_TxnRef"), e);
            result = IpnResult.UNKNOWN_ERROR;
        }
        return Map.of("RspCode", result.rspCode(), "Message", result.message());
    }

    // VNPay bat buoc gui IP nguoi mua. Qua proxy (ngrok, Nginx) thi IP that nam trong X-Forwarded-For.
    // Chay local tren IPv6 ("0:0:0:0:0:0:0:1") -> doi sang 127.0.0.1 cho chac
    private static String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        String ip = forwarded != null && !forwarded.isBlank() ? forwarded.split(",")[0].trim() : request.getRemoteAddr();
        return ip.contains(":") ? "127.0.0.1" : ip;
    }
}
