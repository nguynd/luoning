package com.yuddy.luoning.repository;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.yuddy.luoning.entity.CourseAnnouncement;

public interface CourseAnnouncementRepository extends JpaRepository<CourseAnnouncement, Long> {

    // JOIN san nguoi dang -> doc ten khong N+1
    @EntityGraph(attributePaths = "author")
    Page<CourseAnnouncement> findByCourseId(Long courseId, Pageable pageable);

    @EntityGraph(attributePaths = "author")
    Optional<CourseAnnouncement> findByIdAndCourseId(Long id, Long courseId);

    @Modifying
    @Query("delete from CourseAnnouncement a where a.course.id = :courseId")
    int deleteByCourseId(@Param("courseId") Long courseId);
}
