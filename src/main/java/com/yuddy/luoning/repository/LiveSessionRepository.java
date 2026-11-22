package com.yuddy.luoning.repository;

import com.yuddy.luoning.entity.LiveSession;
import com.yuddy.luoning.entity.LiveSessionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface LiveSessionRepository extends JpaRepository<LiveSession, Long> {

    List<LiveSession> findByCourseIdOrderByScheduledAtDesc(Long courseId);

    // Kem courseId: khong thao tac nham buoi hoc cua khoa khac qua URL (IDOR)
    Optional<LiveSession> findByIdAndCourseId(Long id, Long courseId);

    // Moi khoa chi duoc 1 buoi dang LIVE cung luc
    boolean existsByCourseIdAndStatus(Long courseId, LiveSessionStatus status);

    // Cac buoi dang LIVE tren toan he thong (it, nen loc qua gio bang Java cho de doc)
    List<LiveSession> findByStatus(LiveSessionStatus status);

    @Modifying
    @Query("delete from LiveSession s where s.course.id = :courseId")
    int deleteByCourseId(@Param("courseId") Long courseId);
}
