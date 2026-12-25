package com.ectd.management.dto;

import com.ectd.management.domain.GroupMemberRole;
import com.ectd.management.domain.UserGroup;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public class GroupDtos {

    public record GroupMemberInput(
            @NotNull(message = "User ID is required") UUID userId,
            @NotNull(message = "Group role is required") GroupMemberRole role
    ) {
    }

    public record GroupRequest(
            @NotBlank(message = "Group Name is required") String name,
            String description,
            @Min(value = 1, message = "Number of people must be at least 1") int maxMembers,
            @NotNull(message = "Members list is required") @Valid List<GroupMemberInput> members
    ) {
    }

    public record GroupMemberSummary(
            UUID id,
            String fullName,
            String enrollmentNumber,
            String email,
            String department,
            GroupMemberRole role
    ) {
    }

    public record GroupResponse(
            UUID id,
            String name,
            String description,
            int maxMembers,
            List<GroupMemberSummary> members,
            String createdBy,
            String updatedBy,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static GroupResponse from(UserGroup g) {
            List<GroupMemberSummary> memberSummaries = g.getMembers().stream()
                    .map(m -> new GroupMemberSummary(
                            m.getUser().getId(),
                            m.getUser().getFullName(),
                            m.getUser().getEnrollmentNumber(),
                            m.getUser().getEmail(),
                            m.getUser().getDepartment(),
                            m.getGroupRole()
                    ))
                    .toList();

            return new GroupResponse(
                    g.getId(),
                    g.getName(),
                    g.getDescription(),
                    g.getMaxMembers(),
                    memberSummaries,
                    g.getCreatedBy(),
                    g.getUpdatedBy(),
                    g.getCreatedAt(),
                    g.getUpdatedAt()
            );
        }
    }
}
