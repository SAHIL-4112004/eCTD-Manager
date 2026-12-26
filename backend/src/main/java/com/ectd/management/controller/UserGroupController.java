package com.ectd.management.controller;

import com.ectd.management.domain.StudentBatch;
import com.ectd.management.domain.UserAccount;
import com.ectd.management.domain.UserGroup;
import com.ectd.management.domain.UserGroupMember;
import com.ectd.management.repository.StudentBatchRepository;
import com.ectd.management.repository.UserAccountRepository;
import com.ectd.management.repository.UserGroupMemberRepository;
import com.ectd.management.repository.UserGroupRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/user/groups")
public class UserGroupController {

    private final UserAccountRepository userRepository;
    private final StudentBatchRepository batchRepository;
    private final UserGroupMemberRepository groupMemberRepository;
    private final UserGroupRepository groupRepository;

    public UserGroupController(
            UserAccountRepository userRepository,
            StudentBatchRepository batchRepository,
            UserGroupMemberRepository groupMemberRepository,
            UserGroupRepository groupRepository) {
        this.userRepository = userRepository;
        this.batchRepository = batchRepository;
        this.groupMemberRepository = groupMemberRepository;
        this.groupRepository = groupRepository;
    }

    public record MyGroupSummary(
            String id,
            String type,
            String name,
            Integer passoutYear,
            int totalMembers,
            String myRole
    ) {
    }

    public record GroupMemberProfile(
            String id,
            String fullName,
            String enrollmentNumber,
            String email,
            String contactNumber,
            String department,
            Integer passoutYear,
            String groupRole
    ) {
    }

    @GetMapping
    public List<MyGroupSummary> listMyGroups(@AuthenticationPrincipal UserAccount currentUser) {
        UserAccount user = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        List<MyGroupSummary> result = new ArrayList<>();

        if (user.getBatchId() != null) {
            StudentBatch batch = batchRepository.findById(user.getBatchId()).orElse(null);
            if (batch != null) {
                List<UserAccount> batchMembers = userRepository.findByBatchIdAndRoleName(batch.getId(), "USER");
                result.add(new MyGroupSummary(
                        batch.getId(),
                        "BATCH",
                        "Batch " + batch.getPassoutYear(),
                        batch.getPassoutYear(),
                        batchMembers.size(),
                        null
                ));
            }
        }

        List<UserGroupMember> customMemberships = groupMemberRepository.findByUserId(user.getId());
        for (UserGroupMember membership : customMemberships) {
            UserGroup group = groupRepository.findById(membership.getGroupId()).orElse(null);
            if (group != null) {
                int count = groupMemberRepository.findByGroupId(group.getId()).size();
                result.add(new MyGroupSummary(
                        group.getId(),
                        "CUSTOM",
                        group.getName(),
                        null,
                        count,
                        membership.getGroupRole().name()
                ));
            }
        }

        return result;
    }

    @GetMapping("/{type}/{groupId}/members")
    public List<GroupMemberProfile> listGroupMembers(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String type,
            @PathVariable String groupId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String department) {

        UserAccount user = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        String q = search != null ? search.trim().toLowerCase() : "";
        String deptFilter = department != null ? department.trim().toLowerCase() : "";

        if ("BATCH".equalsIgnoreCase(type)) {
            if (user.getBatchId() == null || !user.getBatchId().equals(groupId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not belong to this batch");
            }

            return userRepository.findByBatchIdAndRoleName(groupId, "USER")
                    .stream()
                    .filter(m -> !m.getId().equals(user.getId()))
                    .filter(m -> matchesFilter(m, q, deptFilter))
                    .map(m -> new GroupMemberProfile(
                            m.getId(),
                            m.getFullName(),
                            m.getEnrollmentNumber(),
                            m.getEmail(),
                            m.getContactNumber(),
                            m.getDepartment(),
                            m.getPassoutYear(),
                            null
                    ))
                    .toList();
        }

        if ("CUSTOM".equalsIgnoreCase(type)) {
            if (!groupMemberRepository.existsByGroupIdAndUserId(groupId, user.getId())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not belong to this group");
            }

            List<UserGroupMember> members = groupMemberRepository.findByGroupId(groupId);
            Map<String, UserAccount> usersById = new HashMap<>();
            userRepository.findAllById(members.stream().map(UserGroupMember::getUserId).toList())
                    .forEach(u -> usersById.put(u.getId(), u));

            return members.stream()
                    .filter(m -> !m.getUserId().equals(user.getId()) && usersById.containsKey(m.getUserId()))
                    .filter(m -> matchesFilter(usersById.get(m.getUserId()), q, deptFilter))
                    .map(m -> {
                        UserAccount u = usersById.get(m.getUserId());
                        return new GroupMemberProfile(
                                u.getId(),
                                u.getFullName(),
                                u.getEnrollmentNumber(),
                                u.getEmail(),
                                u.getContactNumber(),
                                u.getDepartment(),
                                u.getPassoutYear(),
                                m.getGroupRole().name()
                        );
                    })
                    .toList();
        }

        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid group type");
    }

    private boolean matchesFilter(UserAccount u, String q, String deptFilter) {
        boolean matchesSearch = q.isEmpty()
                || u.getFullName().toLowerCase().contains(q)
                || u.getEnrollmentNumber().toLowerCase().contains(q);
        boolean matchesDept = deptFilter.isEmpty()
                || u.getDepartment().equalsIgnoreCase(deptFilter);
        return matchesSearch && matchesDept;
    }
}
