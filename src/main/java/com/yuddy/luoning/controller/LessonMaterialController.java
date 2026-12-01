package com.yuddy.luoning.controller;

import com.yuddy.luoning.dto.LessonMaterialResponse;
import com.yuddy.luoning.security.CurrentUser;
import com.yuddy.luoning.service.LessonMaterialService;
import com.yuddy.luoning.service.LessonMaterialService.MaterialFile;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/courses/{courseId}/lessons/{lessonId}/materials")
public class LessonMaterialController {

    private final LessonMaterialService materialService;

    public LessonMaterialController(LessonMaterialService materialService) {
        this.materialService = materialService;
    }

    @GetMapping
    public List<LessonMaterialResponse> getMaterials(@PathVariable Long courseId, @PathVariable Long lessonId,
            @AuthenticationPrincipal Jwt jwt) {
        return materialService.getMaterials(courseId, lessonId, CurrentUser.idOrNull(jwt));
    }

    // form-data: file = <file .pdf>
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public LessonMaterialResponse upload(@PathVariable Long courseId, @PathVariable Long lessonId,
            @RequestParam("file") MultipartFile file, @AuthenticationPrincipal Jwt jwt) {
        return materialService.upload(courseId, lessonId, file, CurrentUser.id(jwt));
    }

    // Tai file: frontend goi kem token (axios, responseType blob) -> mo tab moi hoac luu.
    // inline: trinh duyet MO XEM PDF thay vi bat buoc tai ve; filename* UTF-8 giu dau tieng Viet
    @GetMapping("/{materialId}/file")
    public ResponseEntity<Resource> download(@PathVariable Long courseId, @PathVariable Long lessonId,
            @PathVariable Long materialId, @AuthenticationPrincipal Jwt jwt) {
        MaterialFile file = materialService.download(courseId, lessonId, materialId, CurrentUser.idOrNull(jwt));
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(file.title(), StandardCharsets.UTF_8).build().toString())
                .body(file.resource());
    }

    @DeleteMapping("/{materialId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long courseId, @PathVariable Long lessonId, @PathVariable Long materialId,
            @AuthenticationPrincipal Jwt jwt) {
        materialService.delete(courseId, lessonId, materialId, CurrentUser.id(jwt));
    }
}
