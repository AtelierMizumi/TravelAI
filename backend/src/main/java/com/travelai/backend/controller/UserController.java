package com.travelai.backend.controller;

import com.travelai.backend.entity.User;
import com.travelai.backend.repository.UserRepository;
import com.travelai.backend.security.ApiSecurity;
import com.travelai.backend.security.PasswordHashes;
import com.travelai.backend.security.SessionService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private static final Set<String> ALLOWED_ROLES = Set.of("USER", "ADMIN");
    private static final Set<String> ALLOWED_STATUSES = Set.of("active", "blocked");

    private final UserRepository userRepository;
    private final SessionService sessions;

    public UserController(UserRepository userRepository, SessionService sessions) {
        this.sessions = sessions;
        this.userRepository = userRepository;
    }

    @GetMapping
    public ResponseEntity<?> getAllUsers() {
        ApiSecurity.currentActor().requireAdmin();
        List<User> users = userRepository.findAll();
        return ResponseEntity.ok(users);
    }

    @Transactional
    @PutMapping("/{id}/toggle-status")
    public ResponseEntity<?> toggleStatus(@PathVariable Long id) {
        var actor = ApiSecurity.currentActor();
        actor.requireAdmin();
        if (id != null && actor.id() == id) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Không thể tự khóa tài khoản quản trị đang đăng nhập");
        }

        User user = userRepository.findById(id).orElse(null);

        if (user == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User not found");
        }

        String status =
                user.getStatus() == null
                        ? "active"
                        : user.getStatus();

        user.setStatus(
                status.equalsIgnoreCase("active")
                        ? "blocked"
                        : "active"
        );

        User saved = userRepository.save(user);
        if ("blocked".equals(saved.getStatus())) sessions.revokeUser(id);
        return ResponseEntity.ok(saved);
    }

    @Transactional
    @PutMapping("/{id}/make-admin")
    public ResponseEntity<?> makeAdmin(
            @PathVariable Long id
    ) {
        var actor = ApiSecurity.currentActor();
        actor.requireAdmin();

        User user = userRepository.findById(id).orElse(null);

        if (user == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User not found");
        }

        boolean changed = !"ADMIN".equals(user.getRole());
        user.setRole("ADMIN");
        User saved = userRepository.save(user);
        if (changed && actor.id() != id) sessions.revokeUser(id);
        return ResponseEntity.ok(saved);
    }

    @Transactional
    @PutMapping("/{id}/remove-admin")
    public ResponseEntity<?> removeAdmin(
            @PathVariable Long id
    ) {
        var actor = ApiSecurity.currentActor();
        actor.requireAdmin();
        if (id != null && actor.id() == id) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Không thể tự hạ quyền tài khoản quản trị đang đăng nhập");
        }

        User user = userRepository.findById(id).orElse(null);

        if (user == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User not found");
        }

        boolean changed = !"USER".equals(user.getRole());
        user.setRole("USER");
        User saved = userRepository.save(user);
        if (changed) sessions.revokeUser(id);
        return ResponseEntity.ok(saved);
    }

    @Transactional
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteUser(
            @PathVariable Long id
    ) {
        var actor = ApiSecurity.currentActor();
        actor.requireAdmin();
        if (id != null && actor.id() == id) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Không thể tự xóa tài khoản quản trị đang đăng nhập");
        }

        User user = userRepository.findById(id).orElse(null);

        if (user == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User not found");
        }

        sessions.revokeUser(id);
        userRepository.delete(user);

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "Delete user successfully"
                )
        );
    }

    @Transactional
    @PostMapping
    public ResponseEntity<?> createUser(@RequestBody(required = false) User request) {
        ApiSecurity.currentActor().requireAdmin();
        if (request == null || request.getEmail() == null || request.getEmail().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid email");
        }
        String email = SessionService.normalizeEmail(request.getEmail());
        if (!SessionService.isValidEmail(email)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid email");
        }
        if (userRepository.findByEmail(email).isPresent()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email already exists");
        }
        String role = request.getRole() == null ? "USER" : request.getRole().trim().toUpperCase(Locale.ROOT);
        if (!ALLOWED_ROLES.contains(role)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid role");
        }
        String status = request.getStatus() == null ? "active" : request.getStatus().trim().toLowerCase(Locale.ROOT);
        if (!ALLOWED_STATUSES.contains(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid status");
        }
        String cleanName = request.getName() == null ? "" : SessionService.sanitizeDisplayName(request.getName());
        String cleanBio = request.getBio() == null ? "" : SessionService.validateBio(request.getBio());
        String cleanAvatar = request.getAvatar() == null ? "" : SessionService.validateAvatar(request.getAvatar(), "");
        String encodedPassword = PasswordHashes.encode(request.getPassword());

        User user = User.builder()
                .name(cleanName)
                .email(email)
                .password(encodedPassword)
                .role(role)
                .status(status)
                .bio(cleanBio)
                .avatar(cleanAvatar)
                .build();

        return ResponseEntity.ok(userRepository.save(user));
    }

    @Transactional
    @PutMapping("/{id}")
    public ResponseEntity<?> updateUser(
            @PathVariable Long id,
            @RequestBody(required = false) User request
    ) {
        var actor = ApiSecurity.currentActor();
        actor.requireAdmin();
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid request");
        }
        User user = userRepository.findById(id).orElse(null);

        if (user == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User not found");
        }

        String nextRole = request.getRole() == null ? user.getRole() : request.getRole().trim().toUpperCase(Locale.ROOT);
        if (nextRole != null && !ALLOWED_ROLES.contains(nextRole)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid role");
        }
        String nextStatus = request.getStatus() == null ? user.getStatus() : request.getStatus().trim().toLowerCase(Locale.ROOT);
        if (nextStatus != null && !ALLOWED_STATUSES.contains(nextStatus)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid status");
        }
        if (actor.id() == id && (!"ADMIN".equals(nextRole) || "blocked".equals(nextStatus))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Không thể tự khóa hoặc hạ quyền tài khoản quản trị đang đăng nhập");
        }

        String nextName = request.getName() == null ? null : SessionService.sanitizeDisplayName(request.getName());
        String nextBio = request.getBio() == null ? null : SessionService.validateBio(request.getBio());
        String nextAvatar = request.getAvatar() == null ? null : SessionService.validateAvatar(request.getAvatar(), user.getAvatar());
        String encodedPassword = (request.getPassword() != null && !request.getPassword().isEmpty())
                ? PasswordHashes.encode(request.getPassword())
                : null;

        boolean revoke = !Objects.equals(user.getRole(), nextRole)
                || "blocked".equalsIgnoreCase(nextStatus)
                || encodedPassword != null;
        if (nextName != null) user.setName(nextName);
        if (nextRole != null) user.setRole(nextRole);
        if (nextStatus != null) user.setStatus(nextStatus);
        if (nextBio != null) user.setBio(nextBio);
        if (nextAvatar != null) user.setAvatar(nextAvatar);
        if (encodedPassword != null) user.setPassword(encodedPassword);

        User saved = userRepository.save(user);
        if (revoke) sessions.revokeUser(id);
        return ResponseEntity.ok(saved);
    }
}