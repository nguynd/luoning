package com.yuddy.luoning.controller;

import com.yuddy.luoning.dto.AuthResponse;
import com.yuddy.luoning.dto.ChangePasswordRequest;
import com.yuddy.luoning.dto.UpdateProfileRequest;
import com.yuddy.luoning.dto.UserResponse;
import com.yuddy.luoning.security.CurrentUser;
import com.yuddy.luoning.service.AuthService;
import com.yuddy.luoning.service.UserService;
import jakarta.validation.Valid;
import java.time.Duration;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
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
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final AuthService authService;

    public UserController(UserService userService, AuthService authService) {
        this.userService = userService;
        this.authService = authService;
    }

    @GetMapping("/me")
    public UserResponse me(@AuthenticationPrincipal Jwt jwt) {
        return userService.getMe(CurrentUser.id(jwt));
    }

    @PutMapping("/me")
    public UserResponse updateProfile(@Valid @RequestBody UpdateProfileRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return userService.updateProfile(CurrentUser.id(jwt), request);
    }

    // Tra ve token moi (AuthResponse) -> FE thay token dang luu, khong bi dang xuat
    @PutMapping("/me/password")
    public AuthResponse changePassword(@Valid @RequestBody ChangePasswordRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return authService.changePassword(CurrentUser.id(jwt), request);
    }

    // form-data: file = <anh jpg/png/webp, toi da 5 MB>. Chi doi duoc anh CUA MINH (id lay tu token)
    @PostMapping(path = "/me/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public UserResponse uploadAvatar(@RequestParam("file") MultipartFile file, @AuthenticationPrincipal Jwt jwt) {
        return userService.uploadAvatar(CurrentUser.id(jwt), file);
    }

    @DeleteMapping("/me/avatar")
    public UserResponse deleteAvatar(@AuthenticationPrincipal Jwt jwt) {
        return userService.deleteAvatar(CurrentUser.id(jwt));
    }

    // CONG KHAI (SecurityConfig): the <img> khong gui kem token. URL co ?v=<ten file> -> cache 1 nam
    @GetMapping("/{id}/avatar")
    public ResponseEntity<Resource> getAvatar(@PathVariable Long id) {
        Resource image = userService.loadAvatar(id);
        MediaType type = MediaTypeFactory.getMediaType(image).orElse(MediaType.APPLICATION_OCTET_STREAM);
        return ResponseEntity.ok()
                .contentType(type)
                .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic())
                .body(image);
    }
}
