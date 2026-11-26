package com.yuddy.luoning.controller;

import com.yuddy.luoning.dto.ExtendSessionRequest;
import com.yuddy.luoning.dto.LiveSessionRequest;
import com.yuddy.luoning.dto.LiveSessionResponse;
import com.yuddy.luoning.dto.LiveSessionTimeResponse;
import com.yuddy.luoning.dto.LiveTokenResponse;
import com.yuddy.luoning.security.CurrentUser;
import com.yuddy.luoning.service.LiveService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// /api/courses/{courseId}/live/sessions; phan quyen chi tiet (chu khoa / da dang ky) nam o LiveService
@RestController
@RequestMapping("/api/courses/{courseId}/live/sessions")
public class LiveController {

    private final LiveService liveService;

    public LiveController(LiveService liveService) {
        this.liveService = liveService;
    }

    @GetMapping
    public List<LiveSessionResponse> getSessions(@PathVariable Long courseId, @AuthenticationPrincipal Jwt jwt) {
        return liveService.getSessions(courseId, CurrentUser.id(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LiveSessionResponse createSession(@PathVariable Long courseId,
            @Valid @RequestBody LiveSessionRequest request, @AuthenticationPrincipal Jwt jwt) {
        return liveService.createSession(courseId, request, CurrentUser.id(jwt));
    }

    @PutMapping("/{sessionId}")
    public LiveSessionResponse updateSession(@PathVariable Long courseId, @PathVariable Long sessionId,
            @Valid @RequestBody LiveSessionRequest request, @AuthenticationPrincipal Jwt jwt) {
        return liveService.updateSession(courseId, sessionId, request, CurrentUser.id(jwt));
    }

    @DeleteMapping("/{sessionId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSession(@PathVariable Long courseId, @PathVariable Long sessionId,
            @AuthenticationPrincipal Jwt jwt) {
        liveService.deleteSession(courseId, sessionId, CurrentUser.id(jwt));
    }

    @PostMapping("/{sessionId}/start")
    public LiveSessionResponse startSession(@PathVariable Long courseId, @PathVariable Long sessionId,
            @AuthenticationPrincipal Jwt jwt) {
        return liveService.startSession(courseId, sessionId, CurrentUser.id(jwt));
    }

    @PostMapping("/{sessionId}/end")
    public LiveSessionResponse endSession(@PathVariable Long courseId, @PathVariable Long sessionId,
            @AuthenticationPrincipal Jwt jwt) {
        return liveService.endSession(courseId, sessionId, CurrentUser.id(jwt));
    }

    // Gia han buoi dang dien ra: { "minutes": 15 }
    @PostMapping("/{sessionId}/extend")
    public LiveSessionTimeResponse extendSession(@PathVariable Long courseId, @PathVariable Long sessionId,
            @Valid @RequestBody ExtendSessionRequest request, @AuthenticationPrincipal Jwt jwt) {
        return liveService.extendSession(courseId, sessionId, request.minutes(), CurrentUser.id(jwt));
    }

    // POST vi moi lan goi tao ra mot token moi
    @PostMapping("/{sessionId}/token")
    public LiveTokenResponse getToken(@PathVariable Long courseId, @PathVariable Long sessionId,
            @AuthenticationPrincipal Jwt jwt) {
        return liveService.getToken(courseId, sessionId, CurrentUser.id(jwt));
    }
}
