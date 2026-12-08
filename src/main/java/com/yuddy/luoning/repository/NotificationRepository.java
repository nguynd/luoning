package com.yuddy.luoning.repository;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.yuddy.luoning.entity.Notification;
import com.yuddy.luoning.entity.NotificationType;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    Page<Notification> findByRecipientId(Long recipientId, Pageable pageable);

    // Cham do tren chuong: dem dong chua doc (dung index recipient_id, is_read)
    long countByRecipientIdAndReadFalse(Long recipientId);

    // Chi danh dau duoc thong bao CUA MINH (id cua nguoi khac -> khong thay)
    Optional<Notification> findByIdAndRecipientId(Long id, Long recipientId);

    // GOP: dong chua doc cung loai + cung khoa cua nguoi nhan (vd "N hoc vien moi dang ky khoa X")
    Optional<Notification> findFirstByRecipientIdAndTypeAndCourseIdAndReadFalse(Long recipientId,
            NotificationType type, Long courseId);

    // "Danh dau tat ca da doc": 1 cau UPDATE, khong tai tung dong len
    @Modifying
    @Query("update Notification n set n.read = true where n.recipient.id = :recipientId and n.read = false")
    int markAllRead(@Param("recipientId") Long recipientId);

    // Don dep dinh ky (chong phinh bang): 1 cau DELETE hang loat, khong tai tung dong len.
    // onlyRead = true: chi xoa dong DA DOC; false: xoa moi dong (ke ca chua doc) cu hon moc
    @Modifying
    @Query("delete from Notification n where n.occurredAt < :before and (n.read = true or :onlyRead = false)")
    int deleteOlderThan(@Param("before") java.time.Instant before, @Param("onlyRead") boolean onlyRead);

    // Mot admin da xu ly khoa -> thong bao "gui duyet" cua CAC admin khac thanh da doc (khoi bam vao roi thay hang trong)
    @Modifying
    @Query("update Notification n set n.read = true where n.course.id = :courseId and n.type = :type and n.read = false")
    int markReadByCourseAndType(@Param("courseId") Long courseId, @Param("type") NotificationType type);

    @Modifying
    @Query("delete from Notification n where n.course.id = :courseId")
    int deleteByCourseId(@Param("courseId") Long courseId);
}
