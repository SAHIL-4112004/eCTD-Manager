package com.ectd.management.dto;

import com.ectd.management.domain.GroupMemberRole;
import com.ectd.management.domain.UserAccount;
import com.ectd.management.domain.UserGroup;
import com.ectd.management.domain.UserGroupMember;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public class GroupDtos {

    public record GroupMemberInput(
            @NotBlank(message = "User ID is required") String userId,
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
            String id,
            String fullName,
            String enrollmentNumber,
            String email,
            String department,
            GroupMemberRole role
    ) {
    }

    public record GroupResponse(
            String id,
            String name,
            String description,
            int maxMembers,
            List<GroupMemberSummary> members,
            String createdBy,
            String updatedBy,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static GroupResponse from(UserGroup g, List<UserGroupMember> groupMembers, Map<String, UserAccount> usersById) {
            List<GroupMemberSummary> memberSummaries = groupMembers.stream()
                    .filter(m -> usersById.containsKey(m.getUserId()))
                    .map(m -> {
                        UserAccount u = usersById.get(m.getUserId());
                        return new GroupMemberSummary(
                                u.getId(),
                                u.getFullName(),
                                u.getEnrollmentNumber(),
                                u.getEmail(),
                                u.getDepartment(),
                                m.getGroupRole()
                        );
                    })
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
