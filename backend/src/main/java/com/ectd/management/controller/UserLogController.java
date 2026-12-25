package com.ectd.management.controller;

import com.ectd.management.domain.ActivityLog;
import com.ectd.management.domain.ActivityResult;
import com.ectd.management.domain.UserAccount;
import com.ectd.management.domain.UserGroupMember;
import com.ectd.management.repository.ActivityLogRepository;
import com.ectd.management.repository.UserAccountRepository;
import com.ectd.management.repository.UserGroupMemberRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.*;

@RestController
@RequestMapping("/api/user/logs")
public class UserLogController {

    private final ActivityLogRepository logRepository;
    private final UserAccountRepository userRepository;
    private final UserGroupMemberRepository groupMemberRepository;

    public UserLogController(
            ActivityLogRepository logRepository,
            UserAccountRepository userRepository,
            UserGroupMemberRepository groupMemberRepository) {
        this.logRepository = logRepository;
        this.userRepository = userRepository;
        this.groupMemberRepository = groupMemberRepository;
    }

    public record ActivityLogDto(
            UUID id,
            UUID userId,
            String userName,
            UUID groupId,
            String groupType,
            String actionType,
            String moduleSection,
            String description,
            UUID relatedDocumentId,
            UUID relatedSubmissionId,
            ActivityResult result,
            Instant createdAt
    ) {
        public static ActivityLogDto from(ActivityLog l) {
            return new ActivityLogDto(
                    l.getId(),
                    l.getUserId(),
                    l.getUserName(),
                    l.getGroupId(),
                    l.getGroupType(),
                    l.getActionType(),
                    l.getModuleSection(),
                    l.getDescription(),
                    l.getRelatedDocumentId(),
                    l.getRelatedSubmissionId(),
                    l.getResult(),
                    l.getCreatedAt()
            );
        }
    }

    public record PagedLogsResponse(
            List<ActivityLogDto> items,
            int page,
            int size,
            long totalElements,
            int totalPages
    ) {
    }

    @GetMapping("/my")
    public PagedLogsResponse getMyLogs(
            @AuthenticationPrincipal UserAccount currentUser,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) String actionType,
            @RequestParam(required = false) String module) {

        int safeSize = Math.min(Math.max(size, 1), 100);
        PageRequest pageable = PageRequest.of(Math.max(page, 0), safeSize, Sort.by(Sort.Direction.DESC, "createdAt"));

        Specification<ActivityLog> spec = buildSpec(
                currentUser.getId(), null, from, to, actionType, module
        );
        Page<ActivityLog> result = logRepository.findAll(spec, pageable);
        return toResponse(result);
    }

    @GetMapping("/group")
    public PagedLogsResponse getGroupLogs(
            @AuthenticationPrincipal UserAccount currentUser,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) UUID groupId,
            @RequestParam(required = false) UUID userId,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) String actionType,
            @RequestParam(required = false) String module) {

        Set<UUID> authorizedGroupIds = getAuthorizedGroupIds(currentUser.getId());
        if (authorizedGroupIds.isEmpty()) {
            return new PagedLogsResponse(List.of(), page, size, 0, 0);
        }

        Collection<UUID> targetGroupIds;
        if (groupId != null) {
            if (!authorizedGroupIds.contains(groupId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not authorized to view logs for this group");
            }
            targetGroupIds = List.of(groupId);
        } else {
            targetGroupIds = authorizedGroupIds;
        }

        int safeSize = Math.min(Math.max(size, 1), 100);
        PageRequest pageable = PageRequest.of(Math.max(page, 0), safeSize, Sort.by(Sort.Direction.DESC, "createdAt"));

        Specification<ActivityLog> spec = buildSpec(
                userId, targetGroupIds, from, to, actionType, module
        );
        Page<ActivityLog> result = logRepository.findAll(spec, pageable);
        return toResponse(result);
    }

    private Specification<ActivityLog> buildSpec(
            UUID userId,
            Collection<UUID> groupIds,
            String from,
            String to,
            String actionType,
            String module) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (userId != null) {
                predicates.add(cb.equal(root.get("userId"), userId));
            }
            if (groupIds != null) {
                predicates.add(root.get("groupId").in(groupIds));
            }
            if (from != null && !from.isBlank()) {
                Instant fromInstant = LocalDate.parse(from.trim()).atStartOfDay().toInstant(ZoneOffset.UTC);
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), fromInstant));
            }
            if (to != null && !to.isBlank()) {
                Instant toInstant = LocalDate.parse(to.trim()).plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC);
                predicates.add(cb.lessThan(root.get("createdAt"), toInstant));
            }
            if (actionType != null && !actionType.isBlank()) {
                predicates.add(cb.equal(cb.upper(root.get("actionType")), actionType.trim().toUpperCase()));
            }
            if (module != null && !module.isBlank()) {
                predicates.add(cb.equal(cb.upper(root.get("moduleSection")), module.trim().toUpperCase()));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private PagedLogsResponse toResponse(Page<ActivityLog> page) {
        return new PagedLogsResponse(
                page.getContent().stream().map(ActivityLogDto::from).toList(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages()
        );
    }

    private Set<UUID> getAuthorizedGroupIds(UUID userId) {
        UserAccount user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        Set<UUID> ids = new HashSet<>();
        if (user.getBatch() != null) {
            ids.add(user.getBatch().getId());
        }
        for (UserGroupMember m : groupMemberRepository.findByUserId(userId)) {
            ids.add(m.getGroup().getId());
        }
        return ids;
    }
}
