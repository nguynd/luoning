package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.Role;
import com.yuddy.luoning.entity.User;

import java.time.Instant;
import java.time.LocalDate;

// Khong tra entity User ra ngoai de tranh lo password
public class UserResponse {

    private final Long id;
    private final String email;
    private final String fullName;
    private final Role role;
    private final Instant createdAt;
    private final boolean locked;
    private final LocalDate dateOfBirth;
    private final String avatarUrl;
    private final String bio;

    public UserResponse(User user) {
        this.locked = user.isLocked();
        this.id = user.getId();
        this.email = user.getEmail();
        this.fullName = user.getFullName();
        this.role = user.getRole();
        this.createdAt = user.getCreatedAt();
        this.dateOfBirth = user.getDateOfBirth();
        this.avatarUrl = avatarUrl(user);
        this.bio = user.getBio();
    }

    // Giong anh bia khoa hoc: ?v=<ten file> -> doi anh la URL moi, trinh duyet cache lau duoc ma khong hien anh cu.
    // static: cac DTO khac (hoi dap, danh gia...) dung lai de hien anh tac gia
    public static String avatarUrl(User user) {
        String fileName = user.getAvatarFileName();
        if (fileName == null) {
            return null;
        }
        return "/api/users/" + user.getId() + "/avatar?v=" + fileName;
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getFullName() {
        return fullName;
    }

    public Role getRole() {
        return role;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public boolean isLocked() {
        return locked;
    }

    public LocalDate getDateOfBirth() {
        return dateOfBirth;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public String getBio() {
        return bio;
    }
}
