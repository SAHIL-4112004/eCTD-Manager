package com.ectd.management.dto;

import com.ectd.management.domain.AccountStatus;
import com.ectd.management.domain.UserAccount;
import jakarta.validation.constraints.*;

import java.time.Instant;
import java.util.UUID;

public class UserDtos {

    public record CreateUserRequest(
            @NotBlank(message = "Full Name is required") String fullName,
            @NotBlank(message = "Student ID / Enrollment Number is required") String enrollmentNumber,
            @NotBlank(message = "Email Address is required") @Email(message = "Invalid email format") String email,
            @NotBlank(message = "Contact Number is required") String contactNumber,
            @NotBlank(message = "Department is required") String department,
            @NotNull(message = "Pass-out Year is required")
            @Min(value = 2000, message = "Pass-out Year must be 2000 or later")
            @Max(value = 2100, message = "Pass-out Year must be 2100 or earlier")
            Integer passoutYear,
            @NotNull(message = "Account Status is required") AccountStatus status
    ) {
    }

    public record UpdateUserRequest(
            @NotBlank(message = "Full Name is required") String fullName,
            @NotBlank(message = "Student ID / Enrollment Number is required") String enrollmentNumber,
            @NotBlank(message = "Email Address is required") @Email(message = "Invalid email format") String email,
            @NotBlank(message = "Contact Number is required") String contactNumber,
            @NotBlank(message = "Department is required") String department,
            @NotNull(message = "Pass-out Year is required")
            @Min(value = 2000, message = "Pass-out Year must be 2000 or later")
            @Max(value = 2100, message = "Pass-out Year must be 2100 or earlier")
            Integer passoutYear,
            @NotNull(message = "Account Status is required") AccountStatus status
    ) {
    }

    public record StatusUpdateRequest(
            @NotNull(message = "Status is required") AccountStatus status,
            String reason
    ) {
    }

    public record UserResponse(
            UUID id,
            String fullName,
            String enrollmentNumber,
            String email,
            String contactNumber,
            String department,
            Integer passoutYear,
            UUID batchId,
            AccountStatus status,
            String statusReason,
            Instant statusUpdatedAt,
            String statusUpdatedBy,
            String role,
            boolean mustChangePassword,
            String createdBy,
            String updatedBy,
            Instant createdAt,
            Instant updatedAt,
            Instant lastLogin
    ) {
        public static UserResponse from(UserAccount u) {
            return new UserResponse(
                    u.getId(),
                    u.getFullName(),
                    u.getEnrollmentNumber(),
                    u.getEmail(),
                    u.getContactNumber(),
                    u.getDepartment(),
                    u.getPassoutYear(),
                    u.getBatch() != null ? u.getBatch().getId() : null,
                    u.getStatus(),
                    u.getStatusReason(),
                    u.getStatusUpdatedAt(),
                    u.getStatusUpdatedBy(),
                    u.getRole().getName(),
                    u.isMustChangePassword(),
                    u.getCreatedBy(),
                    u.getUpdatedBy(),
                    u.getCreatedAt(),
                    u.getUpdatedAt(),
                    u.getLastLogin()
            );
        }
    }

    public record CreatedUserResponse(
            UserResponse user,
            String temporaryPassword
    ) {
    }
}
