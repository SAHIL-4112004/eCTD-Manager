package com.ectd.management.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AuthDtos {

    public record LoginRequest(
            @NotBlank(message = "Email or Employee ID is required") String identifier,
            @NotBlank(message = "Password is required") String password
    ) {
    }

    public record LoginResponse(
            String token,
            UserDtos.UserResponse user
    ) {
    }

    public record ChangePasswordRequest(
            @NotBlank(message = "Current password is required") String currentPassword,
            @NotBlank(message = "New password is required")
            @Size(min = 8, message = "New password must be at least 8 characters")
            String newPassword
    ) {
    }
}
