package com.yuddy.luoning.repository;

import com.yuddy.luoning.entity.Enrollment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {

    boolean existsByUserIdAndCourseId(Long userId, Long courseId);

    Optional<Enrollment> findByUserIdAndCourseId(Long userId, Long courseId);

    // Trang "Khoa hoc cua toi": JOIN san course + giang vien (tranh N+1), moi dang ky len dau
    @EntityGraph(attributePaths = {"course", "course.instructor"})
    List<Enrollment> findByUserIdOrderByEnrolledAtDesc(Long userId);

    boolean existsByCourseId(Long courseId);

    interface StudentCountView {
        Long getCourseId();

        Long getStudentCount();
    }

    @Query("""
            select e.course.id as courseId, count(e) as studentCount
            from Enrollment e
            where e.course.id in :courseIds
            group by e.course.id
            """)
    List<StudentCountView> countByCourseIds(@Param("courseIds") Collection<Long> courseIds);

    // Gui thong bao cho ca lop: CHI lay id hoc vien (khong tai ca entity User / Enrollment)
    @Query("select e.user.id from Enrollment e where e.course.id = :courseId")
    List<Long> findUserIdsByCourseId(@Param("courseId") Long courseId);

    // JOIN san user de lay ten/email ma khong bi N+1
    @EntityGraph(attributePaths = "user")
    Page<Enrollment> findByCourseId(Long courseId, Pageable pageable);

    // Giang vien tim hoc vien trong khoa theo ten / email. pattern da "%...%" va escape o service
    @EntityGraph(attributePaths = "user")
    @Query("""
            select e from Enrollment e
            where e.course.id = :courseId
              and (lower(e.user.email) like :pattern escape '!' or lower(e.user.fullName) like :pattern escape '!')
            """)
    Page<Enrollment> searchByCourseId(@Param("courseId") Long courseId, @Param("pattern") String pattern, Pageable pageable);
}
