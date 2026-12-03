package com.yuddy.luoning.controller;

import java.util.Map;

import com.yuddy.luoning.dto.NotificationResponse;
import com.yuddy.luoning.dto.PageResponse;
import com.yuddy.luoning.security.CurrentUser;
import com.yuddy.luoning.service.NotificationService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

// Thong bao cua CHINH nguoi dang nhap (id lay tu JWT, khong nhan userId tren URL -> khong doc trom duoc cua ai).
// /api/notifications/** roi vao rule anyRequest().authenticated() -> chua dang nhap la 401
@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public PageResponse<NotificationResponse> getMine(@RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size, @AuthenticationPrincipal Jwt jwt) {
        return notificationService.getMine(CurrentUser.id(jwt), page, size);
    }

    // FE goi moi 30 giay: tra 1 con so nho {"count": 3} -> nhe, khong tai ca danh sach
    @GetMapping("/unread-count")
    public Map<String, Long> countUnread(@AuthenticationPrincipal Jwt jwt) {
        return Map.of("count", notificationService.countUnread(CurrentUser.id(jwt)));
    }

    @PutMapping("/{id}/read")
    public NotificationResponse markRead(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return notificationService.markRead(CurrentUser.id(jwt), id);
    }

    @PutMapping("/read-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markAllRead(@AuthenticationPrincipal Jwt jwt) {
        notificationService.markAllRead(CurrentUser.id(jwt));
    }
}
