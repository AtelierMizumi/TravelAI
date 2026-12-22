package com.travelai.backend.controller;

import com.travelai.backend.entity.User;
import com.travelai.backend.repository.UserRepository;
import com.travelai.backend.security.ApiSecurity;
import com.travelai.backend.security.SessionService;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.Objects;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final SessionService sessions;
    private final com.travelai.backend.security.PasswordResetService passwordReset;

    public AuthController(UserRepository userRepository, SessionService sessions, com.travelai.backend.security.PasswordResetService passwordReset) {
        this.userRepository = userRepository;
        this.sessions = sessions;
        this.passwordReset = passwordReset;
    }

    @GetMapping("/me")
    public ResponseEntity<?> me() {
        long id = ApiSecurity.currentActor().id();
        return ResponseEntity.ok(SessionService.view(userRepository.findById(id).orElseThrow()));
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody(required = false) User request) {
        return ResponseEntity.ok(sessions.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody(required = false) User request) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vui lòng nhập thông tin đăng nhập.");
        }
        return ResponseEntity.ok(sessions.login(request.getEmail(), request.getPassword()));
    }

    public record ResetRequest(String email) {}
    public record ResetCode(String email,String code) {}
    public record ResetConfirmation(String email,String ticket,String newPassword,String confirmPassword) {}
    @PostMapping("/password-reset/request")
    public ResponseEntity<?> requestPasswordReset(@RequestBody(required = false) ResetRequest input, jakarta.servlet.http.HttpServletRequest request) {
        if (input == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vui lòng nhập email.");
        }
        passwordReset.request(input.email(),request.getRemoteAddr());
        return ResponseEntity.ok(Map.of("message","Nếu email đã đăng ký, mã xác nhận sẽ được gửi đến email đó."));
    }
    @PostMapping("/password-reset/verify")
    public ResponseEntity<?> verifyPasswordReset(@RequestBody(required = false) ResetCode input, jakarta.servlet.http.HttpServletRequest request) {
        if (input == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mã không hợp lệ, đã hết hạn hoặc đã được sử dụng.");
        }
        String ticket=passwordReset.verifyCode(input.email(),input.code(),request.getRemoteAddr());
        if(ticket==null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mã không hợp lệ, đã hết hạn hoặc đã được sử dụng.");
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(Map.of("ticket",ticket));
    }
    @PostMapping("/password-reset/confirm")
    public ResponseEntity<?> confirmPasswordReset(@RequestBody(required = false) ResetConfirmation input, jakarta.servlet.http.HttpServletRequest request) {
        if(input==null || input.newPassword()==null || input.newPassword().length()<8 || input.newPassword().length()>1024 || !Objects.equals(input.newPassword(),input.confirmPassword()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mật khẩu phải có ít nhất 8 ký tự và hai lần nhập phải khớp.");
        if(!passwordReset.changePassword(input.email(),input.ticket(),input.newPassword(),request.getRemoteAddr()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Phiên xác nhận đã hết hạn hoặc đã được sử dụng. Vui lòng yêu cầu mã mới.");
        return ResponseEntity.ok(Map.of("message","Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại."));
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(@RequestHeader(value="Authorization", required=false) String authorization) {
        sessions.logout(authorization);
        return ResponseEntity.ok(Map.of("message", "Signed out"));
    }

    @Transactional
    @PutMapping("/profile/{id}")
    public ResponseEntity<?> updateProfile(
            @PathVariable Long id,
            @RequestBody(required = false) User request
    ) {
        ApiSecurity.currentActor().requireOwner(id);
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dữ liệu hồ sơ không hợp lệ.");
        }

        User user =
                userRepository.findById(id)
                        .orElse(null);

        if (user == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User not found");
        }

        String nextName = request.getName() == null ? null : SessionService.sanitizeDisplayName(request.getName());
        String nextBio = request.getBio() == null ? null : SessionService.validateBio(request.getBio());
        String nextAvatar = request.getAvatar() == null ? null : SessionService.validateAvatar(request.getAvatar(), user.getAvatar());

        if (nextName != null) {
            user.setName(nextName);
        }
        if (nextBio != null) {
            user.setBio(nextBio);
        }
        if (nextAvatar != null) {
            user.setAvatar(nextAvatar);
        }

        User savedUser =
                userRepository.save(user);

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "Update profile successfully",

                        "user",
                        Map.of(
                                "id", savedUser.getId(),
                                "name", Objects.toString(savedUser.getName(), ""),
                                "email", savedUser.getEmail(),
                                "role", Objects.toString(savedUser.getRole(), "USER"),
                                "status", Objects.toString(savedUser.getStatus(), "active"),
                                "bio",
                                savedUser.getBio() == null
                                        ? ""
                                        : savedUser.getBio(),

                                "avatar",
                                savedUser.getAvatar() == null
                                        ? ""
                                        : savedUser.getAvatar()
                        )
                )
        );
    }

    @PutMapping("/change-password/{id}")
    public ResponseEntity<?> changePassword(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> request
    ) {
        ApiSecurity.currentActor().requireOwner(id);
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vui lòng nhập đầy đủ mật khẩu.");
        }
        sessions.changePassword(id, request.get("oldPassword"), request.get("newPassword"), request.get("confirmPassword"));
        return ResponseEntity.ok(Map.of("message", "Đổi mật khẩu thành công"));
    }
}
