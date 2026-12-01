package com.yuddy.luoning.service;

import com.yuddy.luoning.dto.LessonMaterialResponse;
import com.yuddy.luoning.entity.Lesson;
import com.yuddy.luoning.entity.LessonMaterial;
import com.yuddy.luoning.exception.ApiException;
import com.yuddy.luoning.repository.LessonMaterialRepository;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

// Tai lieu PDF dinh kem bai giang (M1)
@Service
public class LessonMaterialService {

    private final LessonMaterialRepository materialRepository;
    private final MaterialStorageService storageService;
    private final LessonService lessonService;

    public LessonMaterialService(LessonMaterialRepository materialRepository,
            MaterialStorageService storageService,
            LessonService lessonService) {
        this.materialRepository = materialRepository;
        this.storageService = storageService;
        this.lessonService = lessonService;
    }

    // Ket qua tai file: ten goc (dat ten khi tai) + file tren o dia
    public record MaterialFile(String title, Resource resource) {
    }

    @Transactional(readOnly = true)
    public List<LessonMaterialResponse> getMaterials(Long courseId, Long lessonId, Long userId) {
        lessonService.requireFullAccess(courseId, lessonId, userId);
        return materialRepository.findByLessonIdOrderByIdAsc(lessonId).stream()
                .map(LessonMaterialResponse::new)
                .toList();
    }

    @Transactional
    public LessonMaterialResponse upload(Long courseId, Long lessonId, MultipartFile file, Long userId) {
        Lesson lesson = lessonService.findOwnedLesson(courseId, lessonId, userId);
        if (materialRepository.countByLessonId(lessonId) >= LessonMaterial.MAX_PER_LESSON) {
            throw ApiException.badRequest("Moi bai toi da " + LessonMaterial.MAX_PER_LESSON + " tai lieu");
        }
        String fileName = storageService.store(file); // kiem tra %PDF- + dung luong
        LessonMaterial material = materialRepository.save(
                new LessonMaterial(lesson, cleanTitle(file.getOriginalFilename()), fileName, file.getSize()));
        return new LessonMaterialResponse(material);
    }

    @Transactional(readOnly = true)
    public MaterialFile download(Long courseId, Long lessonId, Long materialId, Long userId) {
        lessonService.requireFullAccess(courseId, lessonId, userId);
        LessonMaterial material = findMaterial(lessonId, materialId);
        return new MaterialFile(material.getTitle(), storageService.load(material.getFileName()));
    }

    @Transactional
    public void delete(Long courseId, Long lessonId, Long materialId, Long userId) {
        lessonService.findOwnedLesson(courseId, lessonId, userId);
        LessonMaterial material = findMaterial(lessonId, materialId);
        materialRepository.delete(material);
        storageService.deleteAfterCommit(material.getFileName());
    }

    private LessonMaterial findMaterial(Long lessonId, Long materialId) {
        return materialRepository.findByIdAndLessonId(materialId, lessonId)
                .orElseThrow(() -> ApiException.notFound("Khong tim thay tai lieu"));
    }

    // "C:\fakepath\Slide bai 1.pdf" (mot so trinh duyet cu gui ca duong dan) -> "Slide bai 1.pdf";
    // cat bot neu qua dai, rong thi dat ten mac dinh
    static String cleanTitle(String originalName) {
        String name = originalName == null ? "" : originalName.replace('\\', '/');
        name = name.substring(name.lastIndexOf('/') + 1).trim();
        if (name.isEmpty()) {
            return "Tai lieu.pdf";
        }
        return name.length() > LessonMaterial.MAX_TITLE_LENGTH ? name.substring(0, LessonMaterial.MAX_TITLE_LENGTH) : name;
    }
}
