package com.yuddy.luoning.service;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.yuddy.luoning.dto.CourseRequest;
import com.yuddy.luoning.dto.CourseResponse;
import com.yuddy.luoning.dto.CourseStats;
import com.yuddy.luoning.dto.PageResponse;
import com.yuddy.luoning.entity.Category;
import com.yuddy.luoning.entity.Course;
import com.yuddy.luoning.entity.CourseStatus;
import com.yuddy.luoning.entity.Lesson;
import com.yuddy.luoning.entity.User;
import com.yuddy.luoning.exception.ApiException;
import com.yuddy.luoning.repository.CourseRepository;
import com.yuddy.luoning.repository.EnrollmentRepository;
import com.yuddy.luoning.repository.LessonRepository;

@Service
public class CourseService {

    private final CourseRepository courseRepository;
    private final UserService userService;
    private final LessonRepository lessonRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final VideoStorageService videoStorageService;
    private final ImageStorageService imageStorageService;

    public CourseService(CourseRepository courseRepository,
            UserService userService,
            LessonRepository lessonRepository,
            EnrollmentRepository enrollmentRepository,
            VideoStorageService videoStorageService,
            ImageStorageService imageStorageService) {
        this.courseRepository = courseRepository;
        this.userService = userService;
        this.lessonRepository = lessonRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.videoStorageService = videoStorageService;
        this.imageStorageService = imageStorageService;
    }

    @Transactional(readOnly = true)
    public PageResponse<CourseResponse> searchCourses(String keyword, Category category, int page, int size) {
        // Chan gia tri xau: page am lam PageRequest nem loi, size qua lon lam nang server
        int safePage = Math.max(page, 0);
        int safeSize = Math.clamp(size, 1, 50);
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "id"));

        // Trang chu chi hien khoa dang ban. category null = moi linh vuc
        String trimmed = keyword.trim();
        Page<Course> courses = category == null
                ? courseRepository.findByStatusAndTitleContainingIgnoreCase(CourseStatus.PUBLISHED, trimmed, pageable)
                : courseRepository.findByStatusAndCategoryAndTitleContainingIgnoreCase(
                        CourseStatus.PUBLISHED, category, trimmed, pageable);

        // Thong ke cho CA trang: tong cong 2 cau SQL, du trang co 12 hay 50 khoa
        Map<Long, CourseStats> stats = loadStats(courses.map(Course::getId).getContent());
        return new PageResponse<>(courses.map(course -> new CourseResponse(course, stats.get(course.getId()))));
    }

    // courseId -> thong ke. Khoa chua co bai/hoc vien nao van co mat trong map (gia tri 0).
    private Map<Long, CourseStats> loadStats(Collection<Long> courseIds) {
        Map<Long, CourseStats> result = new HashMap<>();
        if (courseIds.isEmpty()) {
            return result; // "in ()" rong: khong can hoi DB
        }
        for (Long id : courseIds) {
            result.put(id, CourseStats.EMPTY);
        }
        for (var row : lessonRepository.statsByCourseIds(courseIds)) {
            CourseStats old = result.get(row.getCourseId());
            result.put(row.getCourseId(),
                    new CourseStats(row.getLessonCount(), row.getTotalDurationSeconds(), old.studentCount()));
        }
        for (var row : enrollmentRepository.countByCourseIds(courseIds)) {
            CourseStats old = result.get(row.getCourseId());
            result.put(row.getCourseId(),
                    new CourseStats(old.lessonCount(), old.totalDurationSeconds(), row.getStudentCount()));
        }
        return result;
    }

    // Khoa hoc cua giang vien dang dang nhap, moi nhat len dau
    @Transactional(readOnly = true)
    public List<CourseResponse> getMyCourses(Long instructorId) {
        List<Course> courses = courseRepository.findByInstructorIdOrderByIdDesc(instructorId);
        Map<Long, CourseStats> stats = loadStats(courses.stream().map(Course::getId).toList());

        List<CourseResponse> result = new ArrayList<>();
        for (Course course : courses) {
            result.add(new CourseResponse(course, stats.get(course.getId())));
        }
        return result;
    }

    @Transactional
    public CourseResponse createCourse(CourseRequest request, Long instructorId) {
        User instructor = userService.getById(instructorId);

        Course course = new Course(
                request.getTitle(),
                request.getDescription(),
                request.getPrice(),
                instructor);
        applyDetails(course, request);

        return new CourseResponse(courseRepository.save(course));
    }

    @Transactional(readOnly = true)
    public CourseResponse getCourseById(Long id, Long viewerId) {
        Course course = findVisibleCourse(id, viewerId);
        return new CourseResponse(course, loadStats(List.of(id)).get(id));
    }

    // PUBLISHED: ai cung xem duoc. DRAFT/ARCHIVED: chi giang vien cua khoa va hoc vien da dang ky.
    // Nguoi khac nhan 404 nhu the khoa hoc khong ton tai.
    public Course findVisibleCourse(Long id, Long viewerId) {
        Course course = findCourse(id);
        if (course.getStatus() == CourseStatus.PUBLISHED) {
            return course;
        }
        if (viewerId != null && (course.getInstructor().getId().equals(viewerId)
                || enrollmentRepository.existsByUserIdAndCourseId(viewerId, id))) {
            return course;
        }
        throw ApiException.notFound("Khong tim thay khoa hoc");
    }

    public Course findCourse(Long id) {
        return courseRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Khong tim thay khoa hoc"));
    }

    public Course findOwnedCourse(Long id, Long userId) {
        Course course = findCourse(id);
        checkOwner(course, userId);
        return course;
    }

    @Transactional
    public CourseResponse updateCourse(Long id, CourseRequest request, Long currentUserId) {
        Course course = findCourse(id);
        checkOwner(course, currentUserId);

        course.setTitle(request.getTitle());
        course.setDescription(request.getDescription());
        course.setPrice(request.getPrice());
        applyDetails(course, request);

        return new CourseResponse(course);
    }

    @Transactional
    public CourseResponse changeStatus(Long id, CourseStatus newStatus, Long currentUserId) {
        Course course = findOwnedCourse(id, currentUserId);

        // Da co hoc vien thi khong duoc quay ve nhap, chi duoc go (ARCHIVED)
        if (newStatus == CourseStatus.DRAFT && enrollmentRepository.existsByCourseId(id)) {
            throw ApiException.conflict("Khoa hoc da co hoc vien, chi co the go (ARCHIVED)");
        }

        course.setStatus(newStatus);
        return new CourseResponse(course);
    }

    @Transactional
    public CourseResponse uploadThumbnail(Long id, MultipartFile file, Long currentUserId) {
        Course course = findOwnedCourse(id, currentUserId);
        String oldFile = course.getThumbnailFileName();

        course.setThumbnailFileName(imageStorageService.store(file));
        // Anh cu chi bi xoa khi DB da tro sang anh moi
        if (oldFile != null) {
            imageStorageService.deleteAfterCommit(oldFile);
        }
        return new CourseResponse(course);
    }

    @Transactional
    public CourseResponse deleteThumbnail(Long id, Long currentUserId) {
        Course course = findOwnedCourse(id, currentUserId);
        if (course.getThumbnailFileName() != null) {
            imageStorageService.deleteAfterCommit(course.getThumbnailFileName());
            course.setThumbnailFileName(null);
        }
        return new CourseResponse(course);
    }

    @Transactional(readOnly = true)
    public Resource loadThumbnail(Long id) {
        Course course = findCourse(id);
        if (course.getThumbnailFileName() == null) {
            throw ApiException.notFound("Khoa hoc chua co anh bia");
        }
        return imageStorageService.load(course.getThumbnailFileName());
    }

    // Cac truong gioi thieu them. Truong nao request khong gui (null) thi giu nguyen.
    private void applyDetails(Course course, CourseRequest request) {
        if (request.getSubtitle() != null) {
            course.setSubtitle(request.getSubtitle().isBlank() ? null : request.getSubtitle().trim());
        }
        if (request.getLearningOutcomes() != null) {
            course.setLearningOutcomes(joinLines(request.getLearningOutcomes()));
        }
        if (request.getRequirements() != null) {
            course.setRequirements(joinLines(request.getRequirements()));
        }
        if (request.getTargetAudience() != null) {
            course.setTargetAudience(joinLines(request.getTargetAudience()));
        }
        if (request.getCategory() != null) {
            course.setCategory(request.getCategory());
        }
    }

    // ["  muc 1 ", "", "muc\n2"] -> "muc 1\nmuc 2"
    // Bo muc rong; xuong dong BEN TRONG 1 muc doi thanh dau cach (neu khong se bi tach thanh 2 muc)
    private static String joinLines(List<String> items) {
        List<String> clean = items.stream()
                .filter(Objects::nonNull)
                .map(item -> item.replaceAll("\\s*[\\r\\n]+\\s*", " ").trim())
                .filter(item -> !item.isEmpty())
                .toList();
        return clean.isEmpty() ? null : String.join("\n", clean);
    }

    private void checkOwner(Course course, Long userId) {
        if (!course.getInstructor().getId().equals(userId)) {
            throw ApiException.forbidden("Ban khong phai giang vien cua khoa hoc nay");
        }
    }

    @Transactional
    public void deleteCourse(Long id, Long currentUserId) {
        Course course = findCourse(id); // không có → 404
        checkOwner(course, currentUserId); // không phải chủ → 403

        // Hoc vien da dang ky (co the da tra tien) thi khong cho xoa
        if (enrollmentRepository.existsByCourseId(id)) {
            throw ApiException.conflict("Khoa hoc da co hoc vien dang ky, khong the xoa");
        }

        // Xoa bai giang va file video truoc, neu khong khoa ngoai se chan xoa khoa hoc
        List<Lesson> lessons = lessonRepository.findByCourseIdOrderByOrderIndexAsc(id);
        for (Lesson lesson : lessons) {
            if (lesson.getVideoFileName() != null) {
                videoStorageService.deleteAfterCommit(lesson.getVideoFileName());
            }
        }
        lessonRepository.deleteAll(lessons);
        if (course.getThumbnailFileName() != null) {
            imageStorageService.deleteAfterCommit(course.getThumbnailFileName());
        }
        courseRepository.delete(course);
    }

}