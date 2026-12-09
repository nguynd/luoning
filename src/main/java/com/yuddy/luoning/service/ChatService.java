package com.yuddy.luoning.service;

import com.yuddy.luoning.dto.ChatMessageResponse;
import com.yuddy.luoning.entity.ChatMessage;
import com.yuddy.luoning.entity.LiveSession;
import com.yuddy.luoning.exception.ApiException;
import com.yuddy.luoning.repository.ChatMessageRepository;
import com.yuddy.luoning.service.LiveService.MemberSession;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

// Chat trong buoi hoc: Spring kiem tra + luu, LiveKit phat realtime toi ca phong
@Service
public class ChatService {

    // Ten "kenh" trong LiveKit: frontend chi doc goi tin co topic nay la tin chat
    public static final String CHAT_TOPIC = "chat";
    private static final Duration MIN_INTERVAL = Duration.ofSeconds(1);

    private final ChatMessageRepository chatMessageRepository;
    private final LiveService liveService;
    private final UserService userService;
    private final LiveKitRoomClient liveKitRoomClient;
    private final JsonMapper jsonMapper;

    public ChatService(ChatMessageRepository chatMessageRepository,
            LiveService liveService,
            UserService userService,
            LiveKitRoomClient liveKitRoomClient,
            JsonMapper jsonMapper) {
        this.chatMessageRepository = chatMessageRepository;
        this.liveService = liveService;
        this.userService = userService;
        this.liveKitRoomClient = liveKitRoomClient;
        this.jsonMapper = jsonMapper;
    }

    // Lich su: xem duoc ca sau khi buoi hoc ket thuc (de on lai)
    @Transactional(readOnly = true)
    public List<ChatMessageResponse> getMessages(Long courseId, Long sessionId, Long userId) {
        MemberSession access = liveService.requireMemberSession(courseId, sessionId, userId);
        Long instructorId = access.session().getCourse().getInstructor().getId();

        // Lay 100 tin moi nhat (giam dan) roi dao lai -> hien thi tu cu den moi
        List<ChatMessage> latest = new ArrayList<>(chatMessageRepository.findTop100BySessionIdOrderByIdDesc(sessionId));
        Collections.reverse(latest);
        return latest.stream().map(m -> new ChatMessageResponse(m, instructorId)).toList();
    }

    @Transactional
    public ChatMessageResponse sendMessage(Long courseId, Long sessionId, String content, Long userId) {
        MemberSession access = liveService.requireMemberSession(courseId, sessionId, userId);
        LiveSession session = access.session();
        if (!liveService.isLive(session)) {
            throw ApiException.conflict("Buổi học chưa bắt đầu hoặc đã kết thúc");
        }

        // Chong spam don gian: toi da 1 tin moi giay cho moi nguoi
        chatMessageRepository.findTopBySessionIdAndUserIdOrderByIdDesc(sessionId, userId)
                .filter(last -> last.getCreatedAt().plus(MIN_INTERVAL).isAfter(Instant.now()))
                .ifPresent(last -> {
                    throw new ApiException(org.springframework.http.HttpStatus.TOO_MANY_REQUESTS,
                            "Bạn gửi tin quá nhanh, vui lòng chờ một chút");
                });

        ChatMessage message = chatMessageRepository.save(
                new ChatMessage(session, userService.getById(userId), content.trim()));
        ChatMessageResponse response = new ChatMessageResponse(message,
                session.getCourse().getInstructor().getId());

        // Phat toi ca phong SAU KHI luu thanh cong: khong bao gio phat tin ma DB khong co
        liveKitRoomClient.sendDataAfterCommit(session.getRoomName(), CHAT_TOPIC,
                jsonMapper.writeValueAsBytes(response));
        return response;
    }
}
