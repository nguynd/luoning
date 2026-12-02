package com.yuddy.luoning.controller;

import com.yuddy.luoning.dto.CategoryResponse;
import com.yuddy.luoning.entity.Category;
import java.util.List;
import java.util.Arrays;

import java.time.Duration;

import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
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
import org.springframework.web.multipart.MultipartFile;

import com.yuddy.luoning.dto.CourseRequest;
import com.yuddy.luoning.dto.CourseResponse;
import com.yuddy.luoning.dto.CourseStatusRequest;
import com.yuddy.luoning.dto.PageResponse;
import com.yuddy.luoning.security.CurrentUser;
import com.yuddy.luoning.service.CourseService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/courses")
public class CourseController {

    private final CourseService courseService;

    public CourseController(CourseService courseService) {
        this.courseService = courseService;
    }

    // GET /api/courses?q=java&page=0&size=12 (ca 3 tham so deu khong bat buoc)
    @GetMapping
    public PageResponse<CourseResponse> searchCourses(
            @RequestParam(defaultValue = "") String q,
            // ?category=IT. Khong gui = moi linh vuc; gia tri la -> MethodArgumentTypeMismatchException -> 400
            @RequestParam(required = false) Category category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        return courseService.searchCourses(q, category, page, size);
    }

    // Danh sach linh vuc cho frontend (nut loc, o chon trong form).
    // Duong dan co dinh "categories" duoc Spring uu tien hon "/{id}" -> khong bi hieu nham la id.
    // Trang chu: GET /api/courses/featured?type=top-rated&limit=10 (cong khai)
    @GetMapping("/featured")
    public List<CourseResponse> getFeaturedCourses(@RequestParam String type,
            @RequestParam(defaultValue = "10") int limit) {
        return courseService.getFeaturedCourses(type, limit);
    }

    @GetMapping("/categories")
    public List<CategoryResponse> getCategories() {
        return Arrays.stream(Category.values()).map(CategoryResponse::new).toList();
    }

    @PostMapping
    public CourseResponse createCourse(@Valid @RequestBody CourseRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return courseService.createCourse(request, CurrentUser.id(jwt));
    }

    @GetMapping("/{id}")
    public CourseResponse getCourseById(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return courseService.getCourseById(id, CurrentUser.idOrNull(jwt));
    }

    @PutMapping("/{id}")
    public CourseResponse updateCourse(@PathVariable Long id,
            @Valid @RequestBody CourseRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return courseService.updateCourse(id, request, CurrentUser.id(jwt));
    }

    // Body: { "status": "PENDING_REVIEW" } (gui duyet). Xuat ban lan dau phai qua admin:
    // PUT /api/admin/courses/{id}/approve. Cac buoc chuyen hop le: CourseService.INSTRUCTOR_TRANSITIONS
    @PutMapping("/{id}/status")
    public CourseResponse changeStatus(@PathVariable Long id,
            @Valid @RequestBody CourseStatusRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return courseService.changeStatus(id, request.getStatus(), CurrentUser.id(jwt));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCourse(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        courseService.deleteCourse(id, CurrentUser.id(jwt));
    }

    // form-data: file = <anh jpg/png/webp, toi da 2 MB>
    @PostMapping(path = "/{id}/thumbnail", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public CourseResponse uploadThumbnail(@PathVariable Long id,
            @RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal Jwt jwt) {
        return courseService.uploadThumbnail(id, file, CurrentUser.id(jwt));
    }

    @DeleteMapping("/{id}/thumbnail")
    public CourseResponse deleteThumbnail(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return courseService.deleteThumbnail(id, CurrentUser.id(jwt));
    }

    // Cong khai (GET /api/courses/** da permitAll). URL co ?v=<ten file> nen moi lan doi anh la URL moi
    // -> cho trinh duyet cache 1 nam, khong so hien anh cu.
    @GetMapping("/{id}/thumbnail")
    public ResponseEntity<Resource> getThumbnail(@PathVariable Long id) {
        Resource image = courseService.loadThumbnail(id);
        MediaType type = MediaTypeFactory.getMediaType(image).orElse(MediaType.APPLICATION_OCTET_STREAM);
        return ResponseEntity.ok()
                .contentType(type)
                .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic())
                .body(image);
    }

}