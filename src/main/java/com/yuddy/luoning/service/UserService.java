package com.yuddy.luoning.service;

import java.time.LocalDate;
import java.time.ZoneId;

import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.yuddy.luoning.dto.PageResponse;
import com.yuddy.luoning.dto.RegisterRequest;
import com.yuddy.luoning.dto.UpdateProfileRequest;
import com.yuddy.luoning.dto.UserResponse;
import com.yuddy.luoning.entity.Role;
import com.yuddy.luoning.entity.User;
import com.yuddy.luoning.exception.ApiException;
import com.yuddy.luoning.repository.UserRepository;

@Service
public class UserService {

    private static final ZoneId VIETNAM = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final LocalDate MIN_BIRTH_DATE = LocalDate.of(1900, 1, 1);
    private static final int MIN_AGE = 5;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final ImageStorageService imageStorageService;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder,
            ImageStorageService imageStorageService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.imageStorageService = imageStorageService;
    }

    // Dung chung cho hoc vien tu dang ky va admin tao tai khoan giang vien
    @Transactional
    public User createUser(RegisterRequest request, Role role) {
        String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw ApiException.conflict("Email da duoc su dung");
        }

        User user = new User(
                email,
                passwordEncoder.encode(request.getPassword()),
                request.getFullName().trim(),
                role);
        return userRepository.save(user);
    }

    @Transactional
    public UserResponse createInstructor(RegisterRequest request) {
        return new UserResponse(createUser(request, Role.INSTRUCTOR));
    }

    // role == null nghia la lay tat ca
    @Transactional(readOnly = true)
    public PageResponse<UserResponse> getUsers(Role role, String query, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.clamp(size, 1, 50);
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "id"));
        String keyword = query == null ? "" : query.trim().toLowerCase();
        Page<User> users;
        if (!keyword.isEmpty()) {
            // Escape bang "!": go "a_b" tim dung chu "a_b", khong de "_" / "%" thanh ky tu dai dien cua LIKE
            String escaped = keyword.replace("!", "!!").replace("%", "!%").replace("_", "!_");
            users = userRepository.search(role, "%" + escaped + "%", pageable);
        } else {
            users = (role == null)
                    ? userRepository.findAllBy(pageable)
                    : userRepository.findByRole(role, pageable);
        }
        return new PageResponse<>(users.map(UserResponse::new));
    }

    // Khoa hoac mo khoa tai khoan, khong cho khoa admin
    @Transactional
    public UserResponse setLocked(Long id, boolean locked) {
        User user = getById(id);
        if (user.getRole() == Role.ADMIN) {
            throw ApiException.badRequest("Khong the khoa tai khoan admin");
        }
        user.setLocked(locked); // dirty checking tu UPDATE khi commit
        return new UserResponse(user);
    }

    public User getById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Khong tim thay nguoi dung"));
    }

    public UserResponse getMe(Long id) {
        return new UserResponse(getById(id));
    }

    // Ho so (A1): hien chi sua ho ten. Email la ten dang nhap -> doi email can xac minh qua mail (huong phat trien)
    @Transactional
    public UserResponse updateProfile(Long id, UpdateProfileRequest request) {
        User user = getById(id);
        LocalDate dateOfBirth = request.dateOfBirth();
        // @Past chi chan tuong lai; chan them nam vo ly (go nham 0203 thay vi 2003) va tre duoi 5 tuoi
        if (dateOfBirth != null && (dateOfBirth.isBefore(MIN_BIRTH_DATE)
                || dateOfBirth.isAfter(LocalDate.now(VIETNAM).minusYears(MIN_AGE)))) {
            throw ApiException.badRequest("Ngay sinh khong hop le");
        }
        user.setFullName(request.fullName().trim());
        user.setDateOfBirth(dateOfBirth);
        // Bio chi co nghia voi giang vien (hien o trang khoa hoc). Vai tro khac gui len cung khong luu
        if (user.getRole() == Role.INSTRUCTOR) {
            String bio = request.bio() == null ? "" : request.bio().trim();
            user.setBio(bio.isEmpty() ? null : bio);
        }
        return new UserResponse(user);
    }

    // Anh dai dien (P1): dung lai ImageStorageService cua anh bia (kiem tra magic bytes, toi da 5 MB)
    @Transactional
    public UserResponse uploadAvatar(Long id, MultipartFile file) {
        User user = getById(id);
        String oldFile = user.getAvatarFileName();
        user.setAvatarFileName(imageStorageService.store(file));
        // Anh cu chi bi xoa khi DB da tro sang anh moi (rollback -> van con anh cu)
        if (oldFile != null) {
            imageStorageService.deleteAfterCommit(oldFile);
        }
        return new UserResponse(user);
    }

    @Transactional
    public UserResponse deleteAvatar(Long id) {
        User user = getById(id);
        if (user.getAvatarFileName() != null) {
            imageStorageService.deleteAfterCommit(user.getAvatarFileName());
            user.setAvatarFileName(null);
        }
        return new UserResponse(user);
    }

    @Transactional(readOnly = true)
    public Resource loadAvatar(Long id) {
        User user = getById(id);
        if (user.getAvatarFileName() == null) {
            throw ApiException.notFound("Nguoi dung chua co anh dai dien");
        }
        return imageStorageService.load(user.getAvatarFileName());
    }
}
