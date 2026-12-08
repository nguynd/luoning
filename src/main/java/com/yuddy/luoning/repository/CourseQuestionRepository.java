package com.yuddy.luoning.repository;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.yuddy.luoning.entity.CourseQuestion;

public interface CourseQuestionRepository extends JpaRepository<CourseQuestion, Long> {

    // Danh sach hoi dap cua 1 khoa, 2 bo loc tuy chon:
    // - lessonId NULL -> moi bai (ca cau hoi chung); co gia tri -> chi cau hoi cua bai do
    // - status: chua giai dap (resolved = false) / chua ai tra loi (answerCount = 0) -> giang vien loc viec can lam
    // - pattern: "%tu khoa%" (chu thuong), khong tim thi truyen "%" -> khop het (tranh tham so chuoi NULL)
    // EntityGraph: JOIN san nguoi hoi + bai -> khong N+1 khi doc ten (van phan trang duoc, khac JOIN FETCH)
    @EntityGraph(attributePaths = { "author", "lesson" })
    @Query("select q from CourseQuestion q where q.course.id = :courseId "
            + "and (:lessonId is null or q.lesson.id = :lessonId) "
            + "and (lower(q.title) like :pattern or lower(q.body) like :pattern) "
            + "and (:onlyUnresolved = false or q.resolved = false) "
            + "and (:onlyUnanswered = false or q.answerCount = 0)")
    Page<CourseQuestion> search(@Param("courseId") Long courseId, @Param("lessonId") Long lessonId,
            @Param("pattern") String pattern, @Param("onlyUnresolved") boolean onlyUnresolved,
            @Param("onlyUnanswered") boolean onlyUnanswered, Pageable pageable);

    // Cau hoi phai thuoc dung khoa tren URL (khong doan id cau hoi cua khoa khac)
    @EntityGraph(attributePaths = { "author", "lesson" })
    Optional<CourseQuestion> findByIdAndCourseId(Long id, Long courseId);

    // Cong / tru so tra loi NGAY TRONG DB (answer_count = answer_count + 1): 2 nguoi tra loi cung luc van dung.
    // Neu doc len Java, +1 roi luu -> ca 2 cung doc 3, cung luu 4 (mat 1 lan cong - "lost update")
    @Modifying
    @Query("update CourseQuestion q set q.answerCount = q.answerCount + :delta where q.id = :id")
    int addAnswerCount(@Param("id") Long id, @Param("delta") int delta);

    // Xoa bai: cau hoi cua bai KHONG xoa theo (van la FAQ co gia tri) -> chuyen thanh cau hoi chung cua khoa
    @Modifying
    @Query("update CourseQuestion q set q.lesson = null where q.lesson.id = :lessonId")
    int detachFromLesson(@Param("lessonId") Long lessonId);

    @Modifying
    @Query("delete from CourseQuestion q where q.course.id = :courseId")
    int deleteByCourseId(@Param("courseId") Long courseId);
}
