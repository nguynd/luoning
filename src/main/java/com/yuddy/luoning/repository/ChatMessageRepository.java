package com.yuddy.luoning.repository;

import com.yuddy.luoning.entity.ChatMessage;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {

    // 100 tin MOI NHAT (Desc), JOIN san nguoi gui de lay ten -> khong N+1
    @EntityGraph(attributePaths = "user")
    List<ChatMessage> findTop100BySessionIdOrderByIdDesc(Long sessionId);

    // Tin gan nhat cua mot nguoi trong buoi: dung de chong spam
    Optional<ChatMessage> findTopBySessionIdAndUserIdOrderByIdDesc(Long sessionId, Long userId);
}
