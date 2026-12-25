package com.ectd.management.controller;

import com.ectd.management.domain.ActivityResult;
import com.ectd.management.domain.ProfileAuditLog;
import com.ectd.management.domain.UserAccount;
import com.ectd.management.dto.AuthDtos;
import com.ectd.management.dto.UserDtos;
import com.ectd.management.repository.ProfileAuditLogRepository;
import com.ectd.management.repository.UserAccountRepository;
import com.ectd.management.security.JwtService;
import com.ectd.management.service.ActivityLogService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/user")
public class UserProfileController {

    private static final Pattern STRONG_PASSWORD =
            Pattern.compile("^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}$");

    private final UserAccountRepository userRepository;
    private final ProfileAuditLogRepository profileAuditRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final ActivityLogService activityLogService;

    public UserProfileController(
            UserAccountRepository userRepository,
            ProfileAuditLogRepository profileAuditRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            ActivityLogService activityLogService) {
        this.userRepository = userRepository;
        this.profileAuditRepository = profileAuditRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.activityLogService = activityLogService;
    }

    public record UpdateProfileRequest(
            @NotBlank(message = "Email Address is required")
            @Email(message = "Invalid email format")
            String email,
            @NotBlank(message = "Contact Number is required")
            String contactNumber
    ) {
    }

    @GetMapping("/profile")
    public UserDtos.UserResponse getProfile(@AuthenticationPrincipal UserAccount currentUser) {
        UserAccount user = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        return UserDtos.UserResponse.from(user);
    }

    @PutMapping("/profile")
    @Transactional
    public UserDtos.UserResponse updateProfile(
            @AuthenticationPrincipal UserAccount currentUser,
            @Valid @RequestBody UpdateProfileRequest request) {

        UserAccount user = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        String newEmail = request.email().trim().toLowerCase();
        String newContact = request.contactNumber().trim();

        if (!user.getEmail().equalsIgnoreCase(newEmail) && userRepository.existsByEmailIgnoreCase(newEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email address is already in use");
        }

        if (!user.getEmail().equalsIgnoreCase(newEmail)) {
            recordChange(user, "email", user.getEmail(), newEmail);
            user.setEmail(newEmail);
        }

        if (!user.getContactNumber().equals(newContact)) {
            recordChange(user, "contactNumber", user.getContactNumber(), newContact);
            user.setContactNumber(newContact);
        }

        user.setUpdatedBy(user.getEmail());
        UserAccount saved = userRepository.save(user);
        activityLogService.recordUserAction(saved, "PROFILE_UPDATE", "PROFILE_MANAGEMENT",
                "Updated profile email or contact information", ActivityResult.SUCCESS);
        return UserDtos.UserResponse.from(saved);
    }

    @PostMapping("/change-password")
    @Transactional
    public Map<String, Object> changePassword(
            @AuthenticationPrincipal UserAccount currentUser,
            @Valid @RequestBody AuthDtos.ChangePasswordRequest request) {

        UserAccount user = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            activityLogService.recordUserAction(user, "PASSWORD_CHANGE", "PROFILE_MANAGEMENT",
                    "Password change failed: incorrect current password", ActivityResult.FAILURE);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }

        if (!STRONG_PASSWORD.matcher(request.newPassword()).matches()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password must be at least 8 characters and include uppercase, lowercase, number, and special character"
            );
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.setMustChangePassword(false);
        user.setTokenVersion(user.getTokenVersion() + 1);
        user.setUpdatedBy(user.getEmail());

        UserAccount saved = userRepository.save(user);
        String newToken = jwtService.generateToken(saved);
        activityLogService.recordUserAction(saved, "PASSWORD_CHANGE", "PROFILE_MANAGEMENT",
                "Password changed and other active sessions invalidated", ActivityResult.SUCCESS);

        return Map.of(
                "message", "Password updated successfully. Other active sessions have been signed out.",
                "token", newToken,
                "user", UserDtos.UserResponse.from(saved)
        );
    }

    private void recordChange(UserAccount user, String fieldName, String oldValue, String newValue) {
        ProfileAuditLog log = new ProfileAuditLog();
        log.setUserId(user.getId());
        log.setFieldName(fieldName);
        log.setOldValue(oldValue);
        log.setNewValue(newValue);
        log.setChangedBy(user.getEmail());
        profileAuditRepository.save(log);
    }
}
