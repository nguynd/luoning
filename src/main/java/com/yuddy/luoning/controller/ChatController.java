package com.yuddy.luoning.controller;

import com.yuddy.luoning.dto.ChatMessageRequest;
import com.yuddy.luoning.dto.ChatMessageResponse;
import com.yuddy.luoning.security.CurrentUser;
import com.yuddy.luoning.service.ChatService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/courses/{courseId}/live/sessions/{sessionId}/messages")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @GetMapping
    public List<ChatMessageResponse> getMessages(@PathVariable Long courseId, @PathVariable Long sessionId,
            @AuthenticationPrincipal Jwt jwt) {
        return chatService.getMessages(courseId, sessionId, CurrentUser.id(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ChatMessageResponse sendMessage(@PathVariable Long courseId, @PathVariable Long sessionId,
            @Valid @RequestBody ChatMessageRequest request, @AuthenticationPrincipal Jwt jwt) {
        return chatService.sendMessage(courseId, sessionId, request.content(), CurrentUser.id(jwt));
    }
}
