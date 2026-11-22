package com.yuddy.luoning.repository;

import com.yuddy.luoning.entity.ExamType;
import com.yuddy.luoning.entity.Question;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface QuestionRepository extends JpaRepository<Question, Long> {

    // Import lai: tim cau cung ma trong khoa de cap nhat
    Optional<Question> findByCourseIdAndCode(Long courseId, String code);

    List<Question> findByCourseIdOrderByCodeAsc(Long courseId);

    // Kem courseId de khong xoa nham cau hoi cua khoa khac qua URL
    Optional<Question> findByIdAndCourseId(Long id, Long courseId);

    // ... AND exam_type IN (?, ?): dem cau theo muc do cho mot loai de
    // Cac cau co the dua vao de: dung khoa, dung muc do, loai de (MIDTERM|FINAL) hoac BOTH
    List<Question> findByCourseIdAndDifficultyAndExamTypeIn(Long courseId, int difficulty, List<ExamType> examTypes);

    long countByCourseIdAndDifficultyAndExamTypeIn(Long courseId, int difficulty, List<ExamType> examTypes);

    // Xoa khoa hoc: xoa ca ngan hang cau hoi trong 1 cau DELETE
    @Modifying
    @Query("delete from Question q where q.course.id = :courseId")
    int deleteByCourseId(@Param("courseId") Long courseId);
}
