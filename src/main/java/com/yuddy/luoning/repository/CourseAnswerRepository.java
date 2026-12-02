package com.yuddy.luoning.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.yuddy.luoning.entity.CourseAnswer;

public interface CourseAnswerRepository extends JpaRepository<CourseAnswer, Long> {

    // Mo 1 cau hoi: cac tra loi cu truoc moi sau (doc nhu 1 cuoc hoi thoai)
    @EntityGraph(attributePaths = "author")
    List<CourseAnswer> findByQuestionIdOrderByCreatedAtAscIdAsc(Long questionId);

    // Tra loi phai thuoc dung cau hoi tren URL
    @EntityGraph(attributePaths = "author")
    Optional<CourseAnswer> findByIdAndQuestionId(Long id, Long questionId);

    @Modifying
    @Query("delete from CourseAnswer a where a.question.id = :questionId")
    int deleteByQuestionId(@Param("questionId") Long questionId);

    // JPQL delete khong noi bang ngam (a.question.course.id) -> truy van con (giong LessonMaterial)
    @Modifying
    @Query("delete from CourseAnswer a where a.question.id in "
            + "(select q.id from CourseQuestion q where q.course.id = :courseId)")
    int deleteByCourseId(@Param("courseId") Long courseId);
}
