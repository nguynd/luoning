package com.yuddy.luoning.controller;

import com.yuddy.luoning.dto.AuthResponse;
import com.yuddy.luoning.dto.ChangePasswordRequest;
import com.yuddy.luoning.dto.UpdateProfileRequest;
import com.yuddy.luoning.dto.UserResponse;
import com.yuddy.luoning.security.CurrentUser;
import com.yuddy.luoning.service.AuthService;
import com.yuddy.luoning.service.UserService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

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
}
