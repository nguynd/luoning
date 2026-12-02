package com.yuddy.luoning.service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.yuddy.luoning.dto.LessonDetailResponse;
import com.yuddy.luoning.dto.LessonRequest;
import com.yuddy.luoning.dto.LessonResponse;
import com.yuddy.luoning.entity.Course;
import com.yuddy.luoning.entity.Lesson;
import com.yuddy.luoning.exception.ApiException;
import com.yuddy.luoning.repository.CourseQuestionRepository;
import com.yuddy.luoning.repository.LessonMaterialRepository;
import com.yuddy.luoning.repository.LessonProgressRepository;
import com.yuddy.luoning.repository.LessonRepository;
import com.yuddy.luoning.security.VideoTokenService;

@Service
public class LessonService {

    private final LessonRepository lessonRepository;
    private final LessonProgressRepository progressRepository;
    private final CourseService courseService;
    private final EnrollmentService enrollmentService;
    private final VideoStorageService videoStorageService;
    private final VideoTokenService videoTokenService;
    private final LessonMaterialRepository materialRepository;
    private final MaterialStorageService materialStorageService;
    private final CourseQuestionRepository courseQuestionRepository;
    private final String publicBaseUrl;

    public LessonService(LessonRepository lessonRepository,
            LessonProgressRepository progressRepository,
            CourseService courseService,
            EnrollmentService enrollmentService,
            VideoStorageService videoStorageService,
            VideoTokenService videoTokenService,
            LessonMaterialRepository materialRepository,
            MaterialStorageService materialStorageService,
            CourseQuestionRepository courseQuestionRepository,
            @Value("${app.public-base-url}") String publicBaseUrl) {
        this.lessonRepository = lessonRepository;
        this.progressRepository = progressRepository;
        this.courseService = courseService;
        this.enrollmentService = enrollmentService;
        this.videoStorageService = videoStorageService;
        this.videoTokenService = videoTokenService;
        this.materialRepository = materialRepository;
        this.materialStorageService = materialStorageService;
        this.courseQuestionRepository = courseQuestionRepository;
        this.publicBaseUrl = publicBaseUrl;
    }

    @Transactional(readOnly = true)
    public List<LessonResponse> getLessons(Long courseId, Long viewerId) {
        courseService.findVisibleCourse(courseId, viewerId); // không có hoặc không được xem → 404

        return toResponses(courseId, lessonRepository.findByCourseIdOrderByOrderIndexAsc(courseId));
    }

    // Gan so tai lieu cho tung bai (1 truy van cho ca khoa)
    private List<LessonResponse> toResponses(Long courseId, List<Lesson> lessons) {
        Map<Long, Long> materialCounts = new HashMap<>();
        for (LessonMaterialRepository.MaterialCountView row : materialRepository.countByCourseIdGroupByLesson(courseId)) {
            materialCounts.put(row.getLessonId(), row.getTotal());
        }
        List<LessonResponse> result = new ArrayList<>();
        for (Lesson lesson : lessons) {
            result.add(new LessonResponse(lesson, materialCounts.getOrDefault(lesson.getId(), 0L)));
        }
        return result;
    }

    @Transactional
    public LessonResponse createLesson(Long courseId, LessonRequest request, Long currentUserId) {
        Course course = courseService.findOwnedCourse(courseId, currentUserId);

        int nextOrder = lessonRepository.findTopByCourseIdOrderByOrderIndexDesc(courseId)
                .map(last -> last.getOrderIndex() + 1)
                .orElse(1);

        Lesson lesson = new Lesson(
                request.getTitle(),
                nextOrder,
                request.getVideoUrl(),
                request.getDurationSeconds(),
                course);
        lesson.setPreview(Boolean.TRUE.equals(request.getPreview()));

        return new LessonResponse(lessonRepository.save(lesson));
    }

    // currentUserId == null: khach chua dang nhap
    @Transactional(readOnly = true)
    public LessonDetailResponse getLesson(Long courseId, Long lessonId, Long currentUserId) {
        // Khoa nhap/da go thi khach khong duoc biet ton tai -> 404 (ke ca bai preview)
        courseService.findVisibleCourse(courseId, currentUserId);
        Lesson lesson = findLesson(courseId, lessonId);

        boolean fullAccess = hasFullAccess(lesson, currentUserId);
        if (!fullAccess && !lesson.isPreview()) {
            if (currentUserId == null) {
                throw ApiException.unauthorized("Dang nhap va dang ky khoa hoc de xem bai nay");
            }
            throw ApiException.forbidden("Ban chua dang ky khoa hoc nay");
        }

        return toDetail(lesson, currentUserId, fullAccess);
    }

    private boolean hasFullAccess(Lesson lesson, Long userId) {
        if (userId == null) {
            return false;
        }
        return lesson.getCourse().getInstructor().getId().equals(userId)
                || enrollmentService.isEnrolled(userId, lesson.getCourse().getId())
                || courseService.isAdmin(userId); // admin xem het bai de duyet khoa hoc
    }

    @Transactional
    public LessonDetailResponse uploadVideo(Long courseId, Long lessonId, MultipartFile file, Long currentUserId) {
        courseService.findOwnedCourse(courseId, currentUserId); // không phải chủ → 403
        Lesson lesson = findLesson(courseId, lessonId);

        String oldFileName = lesson.getVideoFileName();
        VideoStorageService.StoredVideo stored = videoStorageService.store(file);
        lesson.setVideoFileName(stored.fileName());
        // Thoi luong lay tu chinh file, ghi de so giang vien nhap (neu co)
        lesson.setDurationSeconds(stored.durationSeconds());

        if (oldFileName != null) {
            videoStorageService.deleteAfterCommit(oldFileName); // upload lại thì xóa file cũ
        }
        return toDetail(lesson, currentUserId, true);
    }

    @Transactional
    public LessonDetailResponse updateLesson(Long courseId, Long lessonId, LessonRequest request, Long currentUserId) {
        courseService.findOwnedCourse(courseId, currentUserId);
        Lesson lesson = findLesson(courseId, lessonId);

        lesson.setTitle(request.getTitle());
        // null = khong gui -> giu nguyen. Truoc day gan thang: frontend doi ten bai (chi gui title)
        // se XOA link video ngoai - cung loi voi description cua khoa hoc
        if (request.getVideoUrl() != null) {
            lesson.setVideoUrl(request.getVideoUrl());
        }
        // Bai da upload video: thoi luong do server doc tu file, khong cho sua tay.
        // Chi bai dung link ngoai (videoUrl, server khong doc duoc file) moi lay so giang vien nhap
        if (lesson.getVideoFileName() == null && request.getDurationSeconds() != null) {
            lesson.setDurationSeconds(request.getDurationSeconds());
        }
        if (request.getPreview() != null) {
            lesson.setPreview(request.getPreview());
        }

        return toDetail(lesson, currentUserId, true);
    }

    @Transactional
    public void deleteLesson(Long courseId, Long lessonId, Long currentUserId) {
        courseService.findOwnedCourse(courseId, currentUserId);
        Lesson lesson = findLesson(courseId, lessonId);

        if (lesson.getVideoFileName() != null) {
            videoStorageService.deleteAfterCommit(lesson.getVideoFileName());
        }
        // Tien do cua hoc vien trong bai nay tro toi bai (khoa ngoai) -> xoa truoc
        progressRepository.deleteByLessonId(lessonId);
        // Tai lieu PDF cung tro toi bai: xoa file (sau commit) + dong trong DB
        materialRepository.findFileNamesByLessonId(lessonId).forEach(materialStorageService::deleteAfterCommit);
        materialRepository.deleteByLessonId(lessonId);
        // Hoi dap cua bai KHONG xoa (van la FAQ co ich) -> thanh cau hoi chung cua khoa (lesson_id = NULL)
        courseQuestionRepository.detachFromLesson(lessonId);
        lessonRepository.delete(lesson);

        // Danh so lai cac bai con lai de khong bi hong thu tu (1, 2, 4 → 1, 2, 3)
        List<Lesson> remaining = lessonRepository.findByCourseIdOrderByOrderIndexAsc(courseId);
        for (int i = 0; i < remaining.size(); i++) {
            remaining.get(i).setOrderIndex(i + 1);
        }
    }

    @Transactional
    public List<LessonResponse> reorderLessons(Long courseId, List<Long> lessonIds, Long currentUserId) {
        courseService.findOwnedCourse(courseId, currentUserId);
        List<Lesson> lessons = lessonRepository.findByCourseIdOrderByOrderIndexAsc(courseId);

        // Danh sach gui len phai co dung tat ca bai cua khoa hoc, moi bai mot lan
        Map<Long, Lesson> byId = new HashMap<>();
        for (Lesson lesson : lessons) {
            byId.put(lesson.getId(), lesson);
        }
        if (lessonIds.size() != lessons.size() || !byId.keySet().equals(new HashSet<>(lessonIds))) {
            throw ApiException.badRequest("Danh sach bai giang khong khop voi khoa hoc");
        }

        List<Lesson> reordered = new ArrayList<>();
        for (int i = 0; i < lessonIds.size(); i++) {
            Lesson lesson = byId.get(lessonIds.get(i));
            lesson.setOrderIndex(i + 1);
            reordered.add(lesson);
        }
        return toResponses(courseId, reordered);
    }

    // Quyen da duoc kiem tra luc cap token o getLesson, o day chi kiem tra token
    @Transactional(readOnly = true)
    public Resource loadVideo(Long courseId, Long lessonId, String token) {
        videoTokenService.verify(token, lessonId);

        Lesson lesson = findLesson(courseId, lessonId);
        if (lesson.getVideoFileName() == null) {
            throw ApiException.notFound("Bai giang chua co video");
        }
        return videoStorageService.load(lesson.getVideoFileName());
    }

    // Tai lieu (M1): nguoi goi phai xem duoc DAY DU bai (hoc vien da dang ky / giang vien / admin).
    // Bai "xem thu" mo video cho khach nhung KHONG mo tai lieu. Khach -> 401, chua dang ky -> 403
    @Transactional(readOnly = true)
    public Lesson requireFullAccess(Long courseId, Long lessonId, Long userId) {
        courseService.findVisibleCourse(courseId, userId); // khoa nhap -> 404 voi nguoi ngoai
        Lesson lesson = findLesson(courseId, lessonId);
        if (!hasFullAccess(lesson, userId)) {
            if (userId == null) {
                throw ApiException.unauthorized("Dang nhap va dang ky khoa hoc de xem tai lieu");
            }
            throw ApiException.forbidden("Ban chua dang ky khoa hoc nay");
        }
        return lesson;
    }

    // Chi giang vien cua khoa (404 / 403 giong cac thao tac sua bai khac)
    public Lesson findOwnedLesson(Long courseId, Long lessonId, Long userId) {
        courseService.findOwnedCourse(courseId, userId);
        return findLesson(courseId, lessonId);
    }

    // Bai giang phai thuoc dung khoa hoc tren URL
    private Lesson findLesson(Long courseId, Long lessonId) {
        return lessonRepository.findByIdAndCourseId(lessonId, courseId)
                .orElseThrow(() -> ApiException.notFound("Khong tim thay bai giang"));
    }

    // Video da upload thi tra link phat kem token, chua co thi giu link ngoai cu
    private LessonDetailResponse toDetail(Lesson lesson, Long userId, boolean fullAccess) {
        String videoUrl = lesson.getVideoUrl();
        if (lesson.getVideoFileName() != null) {
            String token = videoTokenService.createToken(userId, lesson.getId());
            videoUrl = publicBaseUrl + "/api/courses/" + lesson.getCourse().getId()
                    + "/lessons/" + lesson.getId() + "/video?token=" + token;
        }
        return new LessonDetailResponse(lesson, videoUrl, fullAccess);
    }
}
