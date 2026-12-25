package com.ectd.management.controller;

import com.ectd.management.domain.AccountStatus;
import com.ectd.management.domain.ActivityResult;
import com.ectd.management.domain.UserAccount;
import com.ectd.management.dto.AuthDtos;
import com.ectd.management.dto.UserDtos;
import com.ectd.management.repository.UserAccountRepository;
import com.ectd.management.security.JwtService;
import com.ectd.management.service.ActivityLogService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserAccountRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final ActivityLogService activityLogService;

    public AuthController(
            UserAccountRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            ActivityLogService activityLogService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.activityLogService = activityLogService;
    }

    @PostMapping("/login")
    public AuthDtos.LoginResponse login(@Valid @RequestBody AuthDtos.LoginRequest request) {
        String identifier = request.identifier().trim();
        UserAccount user = userRepository.findByEmailIgnoreCase(identifier)
                .or(() -> userRepository.findByEnrollmentNumberIgnoreCase(identifier))
                .orElse(null);

        if (user == null) {
            activityLogService.record(null, identifier, null, null, "LOGIN_FAILED", "AUTHENTICATION",
                    "Failed login attempt for unknown identifier", null, null, ActivityResult.FAILURE);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials");
        }

        if (user.getStatus() == AccountStatus.INACTIVE) {
            activityLogService.recordUserAction(user, "LOGIN_FAILED", "AUTHENTICATION",
                    "Login blocked: account is inactive", ActivityResult.FAILURE);
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Account is inactive. Contact Administrator.");
        }
        if (user.getStatus() == AccountStatus.SUSPENDED) {
            activityLogService.recordUserAction(user, "LOGIN_FAILED", "AUTHENTICATION",
                    "Login blocked: account is suspended", ActivityResult.FAILURE);
            String reason = user.getStatusReason() != null && !user.getStatusReason().isBlank()
                    ? " Reason: " + user.getStatusReason()
                    : "";
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Account is suspended." + reason);
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            activityLogService.recordUserAction(user, "LOGIN_FAILED", "AUTHENTICATION",
                    "Invalid password entered", ActivityResult.FAILURE);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials");
        }

        user.setLastLogin(java.time.Instant.now());
        user = userRepository.save(user);

        activityLogService.recordUserAction(user, "LOGIN_SUCCESS", "AUTHENTICATION",
                "User signed in successfully", ActivityResult.SUCCESS);

        String token = jwtService.generateToken(user);
        return new AuthDtos.LoginResponse(token, UserDtos.UserResponse.from(user));
    }

    @PostMapping("/logout")
    public Map<String, String> logout(@AuthenticationPrincipal UserAccount currentUser) {
        if (currentUser != null) {
            activityLogService.recordUserAction(currentUser, "LOGOUT", "AUTHENTICATION",
                    "User signed out", ActivityResult.SUCCESS);
        }
        return Map.of("message", "Logged out");
    }

    @GetMapping("/me")
    public UserDtos.UserResponse me(@AuthenticationPrincipal UserAccount currentUser) {
        return UserDtos.UserResponse.from(currentUser);
    }

    @PostMapping("/change-password")
    public Map<String, Object> changePassword(
            @AuthenticationPrincipal UserAccount currentUser,
            @Valid @RequestBody AuthDtos.ChangePasswordRequest request) {

        if (!passwordEncoder.matches(request.currentPassword(), currentUser.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }

        currentUser.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        currentUser.setMustChangePassword(false);
        currentUser.setTokenVersion(currentUser.getTokenVersion() + 1);
        currentUser.setUpdatedBy(currentUser.getEmail());
        UserAccount saved = userRepository.save(currentUser);
        String newToken = jwtService.generateToken(saved);
        activityLogService.recordUserAction(saved, "PASSWORD_CHANGE", "AUTHENTICATION",
                "User changed password", ActivityResult.SUCCESS);

        return Map.of(
                "message", "Password updated successfully",
                "token", newToken,
                "user", UserDtos.UserResponse.from(saved)
        );
    }
}
