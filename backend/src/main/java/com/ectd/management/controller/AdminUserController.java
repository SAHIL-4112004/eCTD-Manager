package com.ectd.management.controller;

import com.ectd.management.domain.*;
import com.ectd.management.dto.UserDtos;
import com.ectd.management.repository.RoleRepository;
import com.ectd.management.repository.StatusAuditLogRepository;
import com.ectd.management.repository.StudentBatchRepository;
import com.ectd.management.repository.UserAccountRepository;
import com.ectd.management.repository.UserGroupMemberRepository;
import jakarta.validation.Valid;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {

    private static final String TEMP_PASSWORD_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserAccountRepository userRepository;
    private final RoleRepository roleRepository;
    private final StudentBatchRepository batchRepository;
    private final StatusAuditLogRepository auditLogRepository;
    private final UserGroupMemberRepository groupMemberRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminUserController(
            UserAccountRepository userRepository,
            RoleRepository roleRepository,
            StudentBatchRepository batchRepository,
            StatusAuditLogRepository auditLogRepository,
            UserGroupMemberRepository groupMemberRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.batchRepository = batchRepository;
        this.auditLogRepository = auditLogRepository;
        this.groupMemberRepository = groupMemberRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @GetMapping
    public List<UserDtos.UserResponse> listUsers() {
        return userRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream()
                .map(UserDtos.UserResponse::from)
                .toList();
    }

    @GetMapping("/{id}")
    public UserDtos.UserResponse getUser(@PathVariable UUID id) {
        UserAccount user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        return UserDtos.UserResponse.from(user);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public UserDtos.CreatedUserResponse createUser(
            @AuthenticationPrincipal UserAccount admin,
            @Valid @RequestBody UserDtos.CreateUserRequest request) {

        if (userRepository.existsByEmailIgnoreCase(request.email().trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email address is already registered");
        }
        if (userRepository.existsByEnrollmentNumberIgnoreCase(request.enrollmentNumber().trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Enrollment Number is already registered");
        }

        Role userRole = roleRepository.findByName("USER")
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "USER role not configured"));

        StudentBatch batch = findOrCreateBatch(request.passoutYear());
        String tempPassword = generateTemporaryPassword(12);

        UserAccount user = new UserAccount();
        user.setFullName(request.fullName().trim());
        user.setEnrollmentNumber(request.enrollmentNumber().trim());
        user.setEmail(request.email().trim().toLowerCase());
        user.setContactNumber(request.contactNumber().trim());
        user.setDepartment(request.department().trim());
        user.setPassoutYear(request.passoutYear());
        user.setBatch(batch);
        user.setStatus(request.status());
        user.setStatusUpdatedAt(Instant.now());
        user.setStatusUpdatedBy(admin.getEmail());
        user.setRole(userRole);
        user.setPasswordHash(passwordEncoder.encode(tempPassword));
        user.setMustChangePassword(true);
        user.setCreatedBy(admin.getEmail());
        user.setUpdatedBy(admin.getEmail());

        UserAccount saved = userRepository.save(user);
        return new UserDtos.CreatedUserResponse(UserDtos.UserResponse.from(saved), tempPassword);
    }

    @PutMapping("/{id}")
    @Transactional
    public UserDtos.UserResponse updateUser(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserAccount admin,
            @Valid @RequestBody UserDtos.UpdateUserRequest request) {

        UserAccount user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        String newEmail = request.email().trim().toLowerCase();
        if (!user.getEmail().equalsIgnoreCase(newEmail) && userRepository.existsByEmailIgnoreCase(newEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email address is already in use");
        }

        String newEnrollment = request.enrollmentNumber().trim();
        if (!user.getEnrollmentNumber().equalsIgnoreCase(newEnrollment)
                && userRepository.existsByEnrollmentNumberIgnoreCase(newEnrollment)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Enrollment Number is already in use");
        }

        StudentBatch batch = findOrCreateBatch(request.passoutYear());

        user.setFullName(request.fullName().trim());
        user.setEnrollmentNumber(newEnrollment);
        user.setEmail(newEmail);
        user.setContactNumber(request.contactNumber().trim());
        user.setDepartment(request.department().trim());
        user.setPassoutYear(request.passoutYear());
        user.setBatch(batch);

        if (user.getStatus() != request.status()) {
            recordIndividualAudit(admin, user, user.getStatus(), request.status(), null);
            user.setStatus(request.status());
            user.setStatusReason(null);
            user.setStatusUpdatedAt(Instant.now());
            user.setStatusUpdatedBy(admin.getEmail());
        }
        user.setUpdatedBy(admin.getEmail());

        return UserDtos.UserResponse.from(userRepository.save(user));
    }

    @PatchMapping("/{id}/status")
    @Transactional
    public UserDtos.UserResponse updateStatus(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserAccount admin,
            @Valid @RequestBody UserDtos.StatusUpdateRequest request) {

        UserAccount user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        if (user.getId().equals(admin.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot change your own account status");
        }

        String reason = request.reason() != null ? request.reason().trim() : null;
        if (request.status() == AccountStatus.SUSPENDED && (reason == null || reason.isBlank())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A reason is required when suspending an account");
        }

        AccountStatus prev = user.getStatus();
        user.setStatus(request.status());
        user.setStatusReason(request.status() == AccountStatus.SUSPENDED ? reason : null);
        user.setStatusUpdatedAt(Instant.now());
        user.setStatusUpdatedBy(admin.getEmail());
        user.setUpdatedBy(admin.getEmail());

        UserAccount saved = userRepository.save(user);
        recordIndividualAudit(admin, saved, prev, request.status(), reason);
        return UserDtos.UserResponse.from(saved);
    }

    @PostMapping("/{id}/reset-password")
    public Map<String, String> resetTemporaryPassword(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserAccount admin) {

        UserAccount user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        String tempPassword = generateTemporaryPassword(12);
        user.setPasswordHash(passwordEncoder.encode(tempPassword));
        user.setMustChangePassword(true);
        user.setUpdatedBy(admin.getEmail());
        userRepository.save(user);

        return Map.of("temporaryPassword", tempPassword);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deleteUser(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserAccount admin) {

        UserAccount user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        if (user.getId().equals(admin.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot delete your own account");
        }

        groupMemberRepository.deleteByUserId(user.getId());
        userRepository.delete(user);
    }

    private StudentBatch findOrCreateBatch(int passoutYear) {
        return batchRepository.findByPassoutYear(passoutYear)
                .orElseGet(() -> {
                    StudentBatch b = new StudentBatch();
                    b.setPassoutYear(passoutYear);
                    return batchRepository.save(b);
                });
    }

    private void recordIndividualAudit(
            UserAccount admin,
            UserAccount target,
            AccountStatus previous,
            AccountStatus next,
            String reason) {
        StatusAuditLog log = new StatusAuditLog();
        log.setActionType("INDIVIDUAL");
        log.setPerformedBy(admin.getEmail());
        log.setTargetUserId(target.getId());
        log.setTargetUserEmail(target.getEmail());
        log.setPassoutYear(target.getPassoutYear());
        log.setPreviousStatus(previous);
        log.setNewStatus(next);
        log.setReason(reason);
        log.setAffectedCount(1);
        auditLogRepository.save(log);
    }

    private String generateTemporaryPassword(int length) {
        StringBuilder sb = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            sb.append(TEMP_PASSWORD_CHARS.charAt(RANDOM.nextInt(TEMP_PASSWORD_CHARS.length())));
        }
        return sb.toString();
    }
}
