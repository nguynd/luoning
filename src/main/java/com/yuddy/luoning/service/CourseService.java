package com.yuddy.luoning.service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.core.io.Resource;
import org.springframework.beans.factory.annotation.Value;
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
import com.yuddy.luoning.entity.NotificationType;
import com.yuddy.luoning.entity.Role;
import com.yuddy.luoning.entity.User;
import com.yuddy.luoning.exception.ApiException;
import com.yuddy.luoning.repository.ChatMessageRepository;
import com.yuddy.luoning.repository.CourseReviewRepository;
import com.yuddy.luoning.repository.LessonMaterialRepository;
import com.yuddy.luoning.repository.CourseRepository;
import com.yuddy.luoning.repository.EnrollmentRepository;
import com.yuddy.luoning.repository.ExamConfigRepository;
import com.yuddy.luoning.repository.LessonRepository;
import com.yuddy.luoning.repository.LiveSessionRepository;
import com.yuddy.luoning.repository.CourseAnnouncementRepository;
import com.yuddy.luoning.repository.CourseAnswerRepository;
import com.yuddy.luoning.repository.NotificationRepository;
import com.yuddy.luoning.repository.CourseQuestionRepository;
import com.yuddy.luoning.repository.QuestionRepository;

@Service
public class CourseService {

    private final CourseRepository courseRepository;
    private final UserService userService;
    private final LessonRepository lessonRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final VideoStorageService videoStorageService;
    private final ImageStorageService imageStorageService;
    // Chi dung khi xoa khoa hoc: xoa het du lieu con truoc (khoa ngoai)
    private final QuestionRepository questionRepository;
    private final CourseQuestionRepository courseQuestionRepository;
    private final CourseAnswerRepository courseAnswerRepository;
    private final CourseAnnouncementRepository courseAnnouncementRepository;
    private final NotificationRepository notificationRepository;
    private final ExamConfigRepository examConfigRepository;
    private final LiveSessionRepository liveSessionRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final CourseReviewRepository courseReviewRepository;
    // Khoa phai co it nhat bay nhieu danh gia moi vao hang "Danh gia cao nhat" (app.featured.min-reviews)
    private final long featuredMinReviews;
    private final LessonMaterialRepository materialRepository;
    private final MaterialStorageService materialStorageService;
    private final NotificationService notificationService;

    public CourseService(CourseRepository courseRepository,
            UserService userService,
            LessonRepository lessonRepository,
            EnrollmentRepository enrollmentRepository,
            VideoStorageService videoStorageService,
            ImageStorageService imageStorageService,
            QuestionRepository questionRepository,
            ExamConfigRepository examConfigRepository,
            LiveSessionRepository liveSessionRepository,
            ChatMessageRepository chatMessageRepository,
            CourseReviewRepository courseReviewRepository,
            LessonMaterialRepository materialRepository,
            MaterialStorageService materialStorageService,
            CourseQuestionRepository courseQuestionRepository,
            CourseAnswerRepository courseAnswerRepository,
            CourseAnnouncementRepository courseAnnouncementRepository,
            NotificationRepository notificationRepository,
            NotificationService notificationService,
            @Value("${app.featured.min-reviews:3}") long featuredMinReviews) {
        this.courseRepository = courseRepository;
        this.notificationService = notificationService;
        this.userService = userService;
        this.lessonRepository = lessonRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.videoStorageService = videoStorageService;
        this.imageStorageService = imageStorageService;
        this.questionRepository = questionRepository;
        this.examConfigRepository = examConfigRepository;
        this.liveSessionRepository = liveSessionRepository;
        this.chatMessageRepository = chatMessageRepository;
        this.courseReviewRepository = courseReviewRepository;
        this.featuredMinReviews = featuredMinReviews;
        this.materialRepository = materialRepository;
        this.materialStorageService = materialStorageService;
        this.courseQuestionRepository = courseQuestionRepository;
        this.courseAnswerRepository = courseAnswerRepository;
        this.courseAnnouncementRepository = courseAnnouncementRepository;
        this.notificationRepository = notificationRepository;
    }

    // Khoa tieu bieu cho trang chu (H1): type = top-rated | popular | newest
    @Transactional(readOnly = true)
    public List<CourseResponse> getFeaturedCourses(String type, int limit) {
        Pageable top = PageRequest.of(0, Math.clamp(limit, 1, 20));
        List<Long> ids = switch (type) {
            case "top-rated" -> courseRepository.findTopRatedIds(CourseStatus.PUBLISHED, featuredMinReviews, top);
            case "popular" -> courseRepository.findMostPopularIds(CourseStatus.PUBLISHED, top);
            case "newest" -> courseRepository.findNewestIds(CourseStatus.PUBLISHED, top);
            default -> throw ApiException.badRequest("type chỉ được là top-rated, popular hoặc newest");
        };
        if (ids.isEmpty()) {
            return List.of();
        }
        // findByIdIn khong giu thu tu -> sap lai DUNG thu tu xep hang cua buoc 1
        Map<Long, Course> byId = courseRepository.findByIdIn(ids).stream()
                .collect(Collectors.toMap(Course::getId, Function.identity()));
        Map<Long, CourseStats> stats = loadStats(ids); // so bai, hoc vien, diem: van chi vai cau SQL cho ca hang
        return ids.stream()
                .map(byId::get)
                .filter(Objects::nonNull)
                .map(course -> new CourseResponse(course, stats.get(course.getId())))
                .toList();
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
            result.put(row.getCourseId(), new CourseStats(row.getLessonCount(), row.getTotalDurationSeconds(),
                    old.studentCount(), old.averageRating(), old.reviewCount()));
        }
        for (var row : enrollmentRepository.countByCourseIds(courseIds)) {
            CourseStats old = result.get(row.getCourseId());
            result.put(row.getCourseId(), new CourseStats(old.lessonCount(), old.totalDurationSeconds(),
                    row.getStudentCount(), old.averageRating(), old.reviewCount()));
        }
        for (var row : courseReviewRepository.ratingByCourseIds(courseIds)) {
            CourseStats old = result.get(row.getCourseId());
            // 4.666 -> 4.7 (giong ReviewSummaryResponse)
            double average = Math.round(row.getAverage() * 10.0) / 10.0;
            result.put(row.getCourseId(), new CourseStats(old.lessonCount(), old.totalDurationSeconds(),
                    old.studentCount(), average, row.getReviewCount()));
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

    // PUBLISHED: ai cung xem duoc. Trang thai khac: chi giang vien cua khoa, hoc vien da dang ky
    // va admin (phai xem duoc noi dung moi duyet duoc). Nguoi khac nhan 404 nhu the khoa hoc khong ton tai.
    public Course findVisibleCourse(Long id, Long viewerId) {
        Course course = findCourse(id);
        if (course.getStatus() == CourseStatus.PUBLISHED) {
            return course;
        }
        if (viewerId != null && (course.getInstructor().getId().equals(viewerId)
                || enrollmentRepository.existsByUserIdAndCourseId(viewerId, id)
                || isAdmin(viewerId))) {
            return course;
        }
        throw ApiException.notFound("Không tìm thấy khóa học");
    }

    // Them 1 cau SQL, nhung chi chay khi khoa CHUA xuat ban va nguoi xem khong phai chu/hoc vien
    // (truong hop hiem) -> khong anh huong trang chu
    // "Nguoi trong lop": giang vien cua khoa / admin / hoc vien da dang ky. Dung cho noi dung BEN TRONG khoa
    // (hoi dap, cap nhat): khoa nhap ma khong phai chu -> 404, chua dang nhap -> 401, chua dang ky -> 403.
    // Kiem tra truoc khi tim tai nguyen con -> nguoi ngoai khong do duoc id nao ton tai (cau 166)
    public Course requireMember(Long courseId, Long userId) {
        Course course = findVisibleCourse(courseId, userId);
        if (userId == null) {
            throw ApiException.unauthorized("Đăng nhập để xem nội dung này");
        }
        boolean member = course.getInstructor().getId().equals(userId)
                || isAdmin(userId)
                || enrollmentRepository.existsByUserIdAndCourseId(userId, courseId);
        if (!member) {
            throw ApiException.forbidden("Bạn chưa đăng ký khóa học này");
        }
        return course;
    }

    // Giang vien cua khoa hoac admin: duoc quan ly noi dung trong lop (xoa hoi dap, dang cap nhat)
    public boolean isModerator(Course course, Long userId) {
        return course.getInstructor().getId().equals(userId) || isAdmin(userId);
    }

    public boolean isAdmin(Long userId) {
        return userService.getById(userId).getRole() == Role.ADMIN;
    }

    public Course findCourse(Long id) {
        return courseRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy khóa học"));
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

    // Giang vien chi duoc chuyen theo cac mui ten nay. KHONG co DRAFT/PENDING -> PUBLISHED:
    // xuat ban lan dau bat buoc qua admin duyet (approveCourse)
    //   DRAFT          -> PENDING_REVIEW  (gui duyet)
    //   PENDING_REVIEW -> DRAFT           (rut lai de sua tiep)
    //   PUBLISHED      -> ARCHIVED, DRAFT (go; ve nhap neu chua co hoc vien)
    //   ARCHIVED       -> PUBLISHED       (mo lai: da duoc duyet tu truoc)
    private static final Map<CourseStatus, Set<CourseStatus>> INSTRUCTOR_TRANSITIONS = Map.of(
            CourseStatus.DRAFT, Set.of(CourseStatus.PENDING_REVIEW),
            CourseStatus.PENDING_REVIEW, Set.of(CourseStatus.DRAFT),
            CourseStatus.PUBLISHED, Set.of(CourseStatus.ARCHIVED, CourseStatus.DRAFT),
            CourseStatus.ARCHIVED, Set.of(CourseStatus.PUBLISHED));

    @Transactional
    public CourseResponse changeStatus(Long id, CourseStatus newStatus, Long currentUserId) {
        Course course = findOwnedCourse(id, currentUserId);

        if (!allowedTransitions(course).contains(newStatus)) {
            throw ApiException.conflict("Không thể chuyển khóa học từ " + course.getStatus() + " sang " + newStatus);
        }
        // Da co hoc vien thi khong duoc quay ve nhap, chi duoc go (ARCHIVED)
        if (newStatus == CourseStatus.DRAFT && course.getStatus() == CourseStatus.PUBLISHED
                && enrollmentRepository.existsByCourseId(id)) {
            throw ApiException.conflict("Khóa học đã có học viên, chỉ có thể gỡ (ARCHIVED)");
        }
        if (newStatus == CourseStatus.PENDING_REVIEW) {
            // Khoa rong thi admin khong co gi de duyet
            if (!lessonRepository.existsByCourseId(id)) {
                throw ApiException.conflict("Khóa học cần ít nhất 1 bài giảng trước khi gửi duyệt");
            }
            course.setSubmittedAt(Instant.now());
            course.setRejectionReason(null); // gui lai sau khi sua -> xoa ly do cu
            notificationService.notifyCourseSubmitted(course); // chuong cua admin
        }

        course.setStatus(newStatus);
        return new CourseResponse(course);
    }

    // ===== Admin kiem duyet =====

    // Trang quan ly khoa hoc cua admin: moi trang thai, moi nhat truoc, kem thong ke hoc vien / danh gia
    @Transactional(readOnly = true)
    public PageResponse<CourseResponse> getAllCoursesForAdmin(CourseStatus status, String query, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, 50), Sort.by(Sort.Direction.DESC, "id"));
        String keyword = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        // Escape bang "!" giong tim nguoi dung: "a_b" tim dung chu "a_b", khong de "_" thanh ky tu dai dien
        String pattern = "%" + keyword.replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
        Page<Course> courses = courseRepository.adminSearch(status, pattern, pageable);
        Map<Long, CourseStats> stats = loadStats(courses.map(Course::getId).getContent());
        return new PageResponse<>(courses.map(course -> new CourseResponse(course, stats.get(course.getId()))));
    }

    @Transactional(readOnly = true)
    public PageResponse<CourseResponse> getPendingCourses(int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, 50));
        Page<Course> courses = courseRepository.findByStatusOrderBySubmittedAtAsc(CourseStatus.PENDING_REVIEW, pageable);
        Map<Long, CourseStats> stats = loadStats(courses.map(Course::getId).getContent());
        return new PageResponse<>(courses.map(course -> new CourseResponse(course, stats.get(course.getId()))));
    }

    @Transactional
    public CourseResponse approveCourse(Long id) {
        Course course = findPendingCourse(id);
        course.setStatus(CourseStatus.PUBLISHED);
        course.setRejectionReason(null);
        notificationService.notifyReviewResult(course, NotificationType.COURSE_APPROVED, null);
        return new CourseResponse(course);
    }

    @Transactional
    public CourseResponse rejectCourse(Long id, String reason) {
        Course course = findPendingCourse(id);
        // Tra ve nhap kem ly do: giang vien sua xong gui duyet lai
        course.setStatus(CourseStatus.DRAFT);
        course.setRejectionReason(reason.trim());
        notificationService.notifyReviewResult(course, NotificationType.COURSE_REJECTED, reason.trim());
        return new CourseResponse(course);
    }

    // Admin go khoa VI PHAM da xuat ban (xu ly sau khi xuat ban, giong YouTube/Udemy).
    // ARCHIVED: an khoi trang chu, khong ai dang ky moi; hoc vien da tra tien van hoc duoc.
    // Ly do luu vao rejectionReason -> giang vien KHONG tu mo lai duoc, phai sua roi gui duyet lai
    @Transactional
    public CourseResponse takeDownCourse(Long id, String reason) {
        Course course = findCourse(id);
        if (course.getStatus() != CourseStatus.PUBLISHED) {
            throw ApiException.conflict("Chỉ gỡ được khóa học đang xuất bản");
        }
        course.setStatus(CourseStatus.ARCHIVED);
        course.setRejectionReason(reason.trim());
        notificationService.notifyReviewResult(course, NotificationType.COURSE_TAKEN_DOWN, reason.trim());
        return new CourseResponse(course);
    }

    // Khoa bi admin go (ARCHIVED + co ly do): khong cho giang vien tu "mo lai" (ARCHIVED -> PUBLISHED),
    // neu khong thi go cung nhu khong. Chi duoc gui duyet lai, admin duyet thi moi xuat ban
    private static Set<CourseStatus> allowedTransitions(Course course) {
        if (course.getStatus() == CourseStatus.ARCHIVED && course.getRejectionReason() != null) {
            return Set.of(CourseStatus.PENDING_REVIEW);
        }
        return INSTRUCTOR_TRANSITIONS.get(course.getStatus());
    }

    // Chi duyet/tu choi khoa DANG cho duyet: 2 admin cung bam, hoac giang vien vua rut lai -> 409
    private Course findPendingCourse(Long id) {
        Course course = findCourse(id);
        if (course.getStatus() != CourseStatus.PENDING_REVIEW) {
            throw ApiException.conflict("Khóa học không ở trạng thái chờ duyệt");
        }
        return course;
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
            throw ApiException.notFound("Khóa học chưa có ảnh bìa");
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
            throw ApiException.forbidden("Bạn không phải giảng viên của khóa học này");
        }
    }

    @Transactional
    public void deleteCourse(Long id, Long currentUserId) {
        Course course = findCourse(id); // không có → 404
        checkOwner(course, currentUserId); // không phải chủ → 403

        // Hoc vien da dang ky (co the da tra tien) thi khong cho xoa
        if (enrollmentRepository.existsByCourseId(id)) {
            throw ApiException.conflict("Khóa học đã có học viên đăng ký, không thể xóa");
        }

        // Xoa bai giang va file video truoc, neu khong khoa ngoai se chan xoa khoa hoc
        List<Lesson> lessons = lessonRepository.findByCourseIdOrderByOrderIndexAsc(id);
        for (Lesson lesson : lessons) {
            if (lesson.getVideoFileName() != null) {
                videoStorageService.deleteAfterCommit(lesson.getVideoFileName());
            }
        }
        // Tai lieu tro toi bai -> xoa TRUOC bai (con truoc, cha sau)
        materialRepository.findFileNamesByCourseId(id).forEach(materialStorageService::deleteAfterCommit);
        materialRepository.deleteByCourseId(id);
        lessonRepository.deleteAll(lessons);
        // Cac bang con khac cung tro toi khoa hoc. Truoc day quen xoa -> khoa da co cau hoi/buoi live
        // thi XOA LOI (vi pham khoa ngoai, nguoi dung nhan 409 "du lieu khong hop le" kho hieu).
        // Thu tu: con truoc, cha sau (tin nhan -> buoi live)
        questionRepository.deleteByCourseId(id);
        // Hoi dap: tra loi (con) truoc, cau hoi (cha) sau
        courseAnswerRepository.deleteByCourseId(id);
        courseQuestionRepository.deleteByCourseId(id);
        courseAnnouncementRepository.deleteByCourseId(id);
        notificationRepository.deleteByCourseId(id);
        examConfigRepository.deleteByCourseId(id);
        chatMessageRepository.deleteByCourseId(id);
        liveSessionRepository.deleteByCourseId(id);
        courseReviewRepository.deleteByCourseId(id);
        if (course.getThumbnailFileName() != null) {
            imageStorageService.deleteAfterCommit(course.getThumbnailFileName());
        }
        courseRepository.delete(course);
    }

}