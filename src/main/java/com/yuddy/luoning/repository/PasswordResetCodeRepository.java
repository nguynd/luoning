package com.yuddy.luoning.repository;

import java.time.Instant;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.yuddy.luoning.entity.PasswordResetCode;

public interface PasswordResetCodeRepository extends JpaRepository<PasswordResetCode, Long> {

    // Chi ma MOI NHAT con hieu luc: xin ma moi la ma cu tu vo dung
    Optional<PasswordResetCode> findFirstByUserIdOrderByCreatedAtDescIdDesc(Long userId);

    // Dem so ma da gui trong 1 gio qua (chong spam hop thu)
    long countByUserIdAndCreatedAtAfter(Long userId, Instant after);

    // Don dep hang ngay: dong cu hon 1 ngay khong con tac dung (het han + qua cua so dem 1 gio)
    @Modifying
    @Query("delete from PasswordResetCode c where c.createdAt < :before")
    int deleteCreatedBefore(@Param("before") Instant before);
}
