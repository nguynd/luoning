package com.yuddy.luoning.repository;

import com.yuddy.luoning.entity.ExamConfig;
import com.yuddy.luoning.entity.ExamType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ExamConfigRepository extends JpaRepository<ExamConfig, Long> {

    Optional<ExamConfig> findByCourseIdAndExamType(Long courseId, ExamType examType);

    @Modifying
    @Query("delete from ExamConfig c where c.course.id = :courseId")
    int deleteByCourseId(@Param("courseId") Long courseId);
}
