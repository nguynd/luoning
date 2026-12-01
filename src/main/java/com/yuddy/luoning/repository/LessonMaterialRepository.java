package com.yuddy.luoning.repository;

import com.yuddy.luoning.entity.LessonMaterial;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface LessonMaterialRepository extends JpaRepository<LessonMaterial, Long> {

    List<LessonMaterial> findByLessonIdOrderByIdAsc(Long lessonId);

    long countByLessonId(Long lessonId);

    // Tai lieu phai thuoc dung bai tren URL (khong doan id tai lieu cua bai khac)
    Optional<LessonMaterial> findByIdAndLessonId(Long id, Long lessonId);

    // Xoa khoa hoc: can ten file de xoa tren o dia, roi moi xoa dong trong DB
    @Query("select m.fileName from LessonMaterial m where m.lesson.course.id = :courseId")
    List<String> findFileNamesByCourseId(@Param("courseId") Long courseId);

    // JPQL delete khong noi bang ngam (m.lesson.course.id) -> truy van con (giong ChatMessage)
    @Modifying
    @Query("delete from LessonMaterial m where m.lesson.id in "
            + "(select l.id from Lesson l where l.course.id = :courseId)")
    int deleteByCourseId(@Param("courseId") Long courseId);

    // Xoa bai: CHI lay ten file, KHONG tai entity. Entity da tai len ma bi xoa bang JPQL hang loat
    // (khong qua persistence context) -> luc flush Hibernate thay entity "con song" tro toi bai da xoa
    // -> TransientPropertyValueException (loi 500 gap khi test M1)
    @Query("select m.fileName from LessonMaterial m where m.lesson.id = :lessonId")
    List<String> findFileNamesByLessonId(@Param("lessonId") Long lessonId);

    @Modifying
    @Query("delete from LessonMaterial m where m.lesson.id = :lessonId")
    int deleteByLessonId(@Param("lessonId") Long lessonId);
}
