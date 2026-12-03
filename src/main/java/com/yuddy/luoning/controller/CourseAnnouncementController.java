package com.yuddy.luoning.controller;

import com.yuddy.luoning.dto.CourseAnnouncementRequest;
import com.yuddy.luoning.dto.CourseAnnouncementResponse;
import com.yuddy.luoning.dto.PageResponse;
import com.yuddy.luoning.security.CurrentUser;
import com.yuddy.luoning.service.CourseAnnouncementService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/courses/{courseId}/announcements")
public class CourseAnnouncementController {

    private final CourseAnnouncementService announcementService;

    public CourseAnnouncementController(CourseAnnouncementService announcementService) {
        this.announcementService = announcementService;
    }

    @GetMapping
    public PageResponse<CourseAnnouncementResponse> getAnnouncements(@PathVariable Long courseId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size,
            @AuthenticationPrincipal Jwt jwt) {
        return announcementService.getAnnouncements(courseId, page, size, CurrentUser.idOrNull(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CourseAnnouncementResponse create(@PathVariable Long courseId,
            @Valid @RequestBody CourseAnnouncementRequest request, @AuthenticationPrincipal Jwt jwt) {
        return announcementService.create(courseId, request, CurrentUser.id(jwt));
    }

    @PutMapping("/{announcementId}")
    public CourseAnnouncementResponse update(@PathVariable Long courseId, @PathVariable Long announcementId,
            @Valid @RequestBody CourseAnnouncementRequest request, @AuthenticationPrincipal Jwt jwt) {
        return announcementService.update(courseId, announcementId, request, CurrentUser.id(jwt));
    }

    @DeleteMapping("/{announcementId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long courseId, @PathVariable Long announcementId,
            @AuthenticationPrincipal Jwt jwt) {
        announcementService.delete(courseId, announcementId, CurrentUser.id(jwt));
    }
}
