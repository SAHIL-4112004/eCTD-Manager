package com.ectd.management.controller;

import com.ectd.management.domain.ActivityLog;
import com.ectd.management.domain.ActivityResult;
import com.ectd.management.domain.UserAccount;
import com.ectd.management.domain.UserGroupMember;
import com.ectd.management.repository.UserAccountRepository;
import com.ectd.management.repository.UserGroupMemberRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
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

    private final MongoTemplate mongoTemplate;
    private final UserAccountRepository userRepository;
    private final UserGroupMemberRepository groupMemberRepository;

    public UserLogController(
            MongoTemplate mongoTemplate,
            UserAccountRepository userRepository,
            UserGroupMemberRepository groupMemberRepository) {
        this.mongoTemplate = mongoTemplate;
        this.userRepository = userRepository;
        this.groupMemberRepository = groupMemberRepository;
    }

    public record ActivityLogDto(
            String id,
            String userId,
            String userName,
            String groupId,
            String groupType,
            String actionType,
            String moduleSection,
            String description,
            String relatedDocumentId,
            String relatedSubmissionId,
            String projectId,
            String ectdElementId,
            String previousStatus,
            String updatedStatus,
            String remark,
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
                    l.getProjectId(),
                    l.getEctdElementId(),
                    l.getPreviousStatus(),
                    l.getUpdatedStatus(),
                    l.getRemark(),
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

        return executeQuery(currentUser.getId(), null, page, size, from, to, actionType, module);
    }

    @GetMapping("/group")
    public PagedLogsResponse getGroupLogs(
            @AuthenticationPrincipal UserAccount currentUser,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String groupId,
            @RequestParam(required = false) String userId,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) String actionType,
            @RequestParam(required = false) String module) {

        Set<String> authorizedGroupIds = getAuthorizedGroupIds(currentUser.getId());
        if (authorizedGroupIds.isEmpty()) {
            return new PagedLogsResponse(List.of(), page, size, 0, 0);
        }

        Collection<String> targetGroupIds;
        if (groupId != null && !groupId.isBlank()) {
            if (!authorizedGroupIds.contains(groupId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not authorized to view logs for this group");
            }
            targetGroupIds = List.of(groupId);
        } else {
            targetGroupIds = authorizedGroupIds;
        }

        return executeQuery(userId, targetGroupIds, page, size, from, to, actionType, module);
    }

    private PagedLogsResponse executeQuery(
            String userId,
            Collection<String> groupIds,
            int page,
            int size,
            String from,
            String to,
            String actionType,
            String module) {

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);

        List<Criteria> criteriaList = new ArrayList<>();
        if (userId != null && !userId.isBlank()) {
            criteriaList.add(Criteria.where("userId").is(userId));
        }
        if (groupIds != null) {
            criteriaList.add(Criteria.where("groupId").in(groupIds));
        }
        if (from != null && !from.isBlank()) {
            Instant fromInstant = LocalDate.parse(from.trim()).atStartOfDay().toInstant(ZoneOffset.UTC);
            criteriaList.add(Criteria.where("createdAt").gte(fromInstant));
        }
        if (to != null && !to.isBlank()) {
            Instant toInstant = LocalDate.parse(to.trim()).plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC);
            criteriaList.add(Criteria.where("createdAt").lt(toInstant));
        }
        if (actionType != null && !actionType.isBlank()) {
            criteriaList.add(Criteria.where("actionType").is(actionType.trim().toUpperCase()));
        }
        if (module != null && !module.isBlank()) {
            criteriaList.add(Criteria.where("moduleSection").is(module.trim().toUpperCase()));
        }

        Query query = new Query();
        if (!criteriaList.isEmpty()) {
            query.addCriteria(new Criteria().andOperator(criteriaList.toArray(new Criteria[0])));
        }

        long total = mongoTemplate.count(query, ActivityLog.class);
        query.with(PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt")));
        List<ActivityLogDto> items = mongoTemplate.find(query, ActivityLog.class)
                .stream()
                .map(ActivityLogDto::from)
                .toList();

        int totalPages = (int) Math.ceil((double) total / safeSize);
        return new PagedLogsResponse(items, safePage, safeSize, total, totalPages);
    }

    private Set<String> getAuthorizedGroupIds(String userId) {
        UserAccount user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        Set<String> ids = new HashSet<>();
        if (user.getBatchId() != null) {
            ids.add(user.getBatchId());
        }
        for (UserGroupMember m : groupMemberRepository.findByUserId(userId)) {
            ids.add(m.getGroupId());
        }
        return ids;
    }
}
