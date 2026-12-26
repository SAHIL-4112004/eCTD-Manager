package com.ectd.management.controller;

import com.ectd.management.domain.*;
import com.ectd.management.repository.EctdSubmissionRepository;
import com.ectd.management.repository.SubmissionDocumentRepository;
import com.ectd.management.repository.UserAccountRepository;
import com.ectd.management.repository.UserGroupMemberRepository;
import com.ectd.management.service.ActivityLogService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/user/submissions")
public class UserSubmissionController {

    private final EctdSubmissionRepository submissionRepository;
    private final SubmissionDocumentRepository documentRepository;
    private final UserAccountRepository userRepository;
    private final UserGroupMemberRepository groupMemberRepository;
    private final ActivityLogService activityLogService;

    public UserSubmissionController(
            EctdSubmissionRepository submissionRepository,
            SubmissionDocumentRepository documentRepository,
            UserAccountRepository userRepository,
            UserGroupMemberRepository groupMemberRepository,
            ActivityLogService activityLogService) {
        this.submissionRepository = submissionRepository;
        this.documentRepository = documentRepository;
        this.userRepository = userRepository;
        this.groupMemberRepository = groupMemberRepository;
        this.activityLogService = activityLogService;
    }

    public record SubmissionSummary(
            String id,
            String submissionCode,
            String submissionName,
            String projectName,
            String submissionType,
            String version,
            SubmissionStatus status,
            Instant finalizedAt,
            String createdByUserId,
            String createdByName,
            String createdByEnrollment,
            String groupId,
            String groupName
    ) {
        public static SubmissionSummary from(EctdSubmission s) {
            return new SubmissionSummary(
                    s.getId(),
                    s.getSubmissionCode(),
                    s.getSubmissionName(),
                    s.getProjectName(),
                    s.getSubmissionType(),
                    s.getVersion(),
                    s.getStatus(),
                    s.getFinalizedAt(),
                    s.getCreatedByUserId(),
                    s.getCreatedByName(),
                    s.getCreatedByEnrollment(),
                    s.getGroupId(),
                    s.getGroupName()
            );
        }
    }

    public record SubmissionDocumentDto(
            String id,
            int moduleNumber,
            String fileName,
            String fileType,
            String googleDriveFileId,
            String googleDriveUrl,
            Instant createdAt
    ) {
        public static SubmissionDocumentDto from(SubmissionDocument d) {
            return new SubmissionDocumentDto(
                    d.getId(),
                    d.getModuleNumber(),
                    d.getFileName(),
                    d.getFileType(),
                    d.getGoogleDriveFileId(),
                    d.getGoogleDriveUrl(),
                    d.getCreatedAt()
            );
        }
    }

    public record SubmissionDetail(
            SubmissionSummary submission,
            String createdByEmail,
            String createdByDepartment,
            boolean module1Completed,
            boolean module2Completed,
            boolean module3Completed,
            boolean module4Completed,
            boolean module5Completed,
            List<SubmissionDocumentDto> documents
    ) {
    }

    @GetMapping("/my")
    public List<SubmissionSummary> listMySubmissions(@AuthenticationPrincipal UserAccount currentUser) {
        return submissionRepository
                .findByCreatedByUserIdAndStatusAndModule1CompletedTrueAndModule2CompletedTrueAndModule3CompletedTrueAndModule4CompletedTrueAndModule5CompletedTrueAndFinalizedAtIsNotNullOrderByFinalizedAtDesc(
                        currentUser.getId(), SubmissionStatus.FINALIZED)
                .stream()
                .map(SubmissionSummary::from)
                .toList();
    }

    @GetMapping("/group")
    public List<SubmissionSummary> listGroupSubmissions(@AuthenticationPrincipal UserAccount currentUser) {
        Set<String> groupIds = getAuthorizedGroupIds(currentUser.getId());
        if (groupIds.isEmpty()) {
            return List.of();
        }
        return submissionRepository
                .findByGroupIdInAndStatusAndModule1CompletedTrueAndModule2CompletedTrueAndModule3CompletedTrueAndModule4CompletedTrueAndModule5CompletedTrueAndFinalizedAtIsNotNullOrderByFinalizedAtDesc(
                        groupIds, SubmissionStatus.FINALIZED)
                .stream()
                .map(SubmissionSummary::from)
                .toList();
    }

    @GetMapping("/{id}")
    public SubmissionDetail getSubmissionDetails(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String id) {

        EctdSubmission s = submissionRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Submission not found"));

        boolean isFinalized = s.getStatus() == SubmissionStatus.FINALIZED
                && s.isModule1Completed()
                && s.isModule2Completed()
                && s.isModule3Completed()
                && s.isModule4Completed()
                && s.isModule5Completed()
                && s.getFinalizedAt() != null;

        if (!isFinalized) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Finalized submission not found");
        }

        Set<String> groupIds = getAuthorizedGroupIds(currentUser.getId());
        boolean isCreator = s.getCreatedByUserId().equals(currentUser.getId());
        boolean isGroupMember = s.getGroupId() != null && groupIds.contains(s.getGroupId());

        if (!isCreator && !isGroupMember) {
            activityLogService.record(currentUser, null, s.getGroupId(), s.getGroupType(),
                    "SUBMISSION_VIEW_DENIED", "ECTD",
                    "Unauthorized attempt to view submission " + s.getSubmissionCode(),
                    null, s.getId(), ActivityResult.FAILURE);
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not authorized to view this submission");
        }

        List<SubmissionDocumentDto> docs = documentRepository
                .findBySubmissionIdOrderByModuleNumberAscFileNameAsc(s.getId())
                .stream()
                .map(SubmissionDocumentDto::from)
                .toList();

        activityLogService.record(currentUser, null, s.getGroupId(), s.getGroupType(),
                "SUBMISSION_VIEWED", "ECTD",
                "Viewed finalized submission " + s.getSubmissionCode(),
                null, s.getId(), ActivityResult.SUCCESS);

        return new SubmissionDetail(
                SubmissionSummary.from(s),
                s.getCreatedByEmail(),
                s.getCreatedByDepartment(),
                s.isModule1Completed(),
                s.isModule2Completed(),
                s.isModule3Completed(),
                s.isModule4Completed(),
                s.isModule5Completed(),
                docs
        );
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
