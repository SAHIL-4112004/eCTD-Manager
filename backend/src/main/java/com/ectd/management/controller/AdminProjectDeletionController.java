package com.ectd.management.controller;

import com.ectd.management.domain.*;
import com.ectd.management.repository.*;
import com.ectd.management.service.ActivityLogService;
import com.ectd.management.service.DocumentStorageService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/admin/project-deletions")
public class AdminProjectDeletionController {

    private final ProjectDeletionRequestRepository deletionRequestRepository;
    private final ProjectRepository projectRepository;
    private final M1DocumentRepository m1DocumentRepository;
    private final M1DocumentVersionRepository m1DocumentVersionRepository;
    private final M1FormSubmissionRepository m1FormSubmissionRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final ProjectPermissionRepository projectPermissionRepository;
    private final ProjectAdminRepository projectAdminRepository;
    private final ProjectAuditLogRepository projectAuditLogRepository;
    private final EuEnvelopeRepository euEnvelopeRepository;
    private final ProjectSequenceRepository projectSequenceRepository;
    private final DocumentStorageService storageService;
    private final ActivityLogService activityLogService;

    public AdminProjectDeletionController(
            ProjectDeletionRequestRepository deletionRequestRepository,
            ProjectRepository projectRepository,
            M1DocumentRepository m1DocumentRepository,
            M1DocumentVersionRepository m1DocumentVersionRepository,
            M1FormSubmissionRepository m1FormSubmissionRepository,
            ProjectMemberRepository projectMemberRepository,
            ProjectPermissionRepository projectPermissionRepository,
            ProjectAdminRepository projectAdminRepository,
            ProjectAuditLogRepository projectAuditLogRepository,
            EuEnvelopeRepository euEnvelopeRepository,
            ProjectSequenceRepository projectSequenceRepository,
            DocumentStorageService storageService,
            ActivityLogService activityLogService) {
        this.deletionRequestRepository = deletionRequestRepository;
        this.projectRepository = projectRepository;
        this.m1DocumentRepository = m1DocumentRepository;
        this.m1DocumentVersionRepository = m1DocumentVersionRepository;
        this.m1FormSubmissionRepository = m1FormSubmissionRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.projectPermissionRepository = projectPermissionRepository;
        this.projectAdminRepository = projectAdminRepository;
        this.projectAuditLogRepository = projectAuditLogRepository;
        this.euEnvelopeRepository = euEnvelopeRepository;
        this.projectSequenceRepository = projectSequenceRepository;
        this.storageService = storageService;
        this.activityLogService = activityLogService;
    }

    public record ReviewNoteRequest(String reviewNote) {
    }

    @GetMapping
    public List<ProjectDeletionRequest> listRequests(@RequestParam(required = false) String status) {
        if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
            return deletionRequestRepository.findByStatusOrderByRequestedAtDesc(status.trim().toUpperCase());
        }
        return deletionRequestRepository.findAllByOrderByRequestedAtDesc();
    }

    @PostMapping("/{requestId}/approve")
    public ProjectDeletionRequest approveDeletion(
            @AuthenticationPrincipal UserAccount admin,
            @PathVariable String requestId,
            @RequestBody(required = false) ReviewNoteRequest body) {

        ProjectDeletionRequest req = deletionRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Deletion request not found"));

        if (!"PENDING".equals(req.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Deletion request has already been " + req.getStatus().toLowerCase());
        }

        Project project = projectRepository.findById(req.getProjectId()).orElse(null);
        if (project != null) {
            try {
                storageService.deleteProjectFolder(project.getProjectCode());
            } catch (IOException ex) {
                throw new ResponseStatusException(
                        HttpStatus.INTERNAL_SERVER_ERROR,
                        "Failed to delete project folder from Google Drive: " + ex.getMessage());
            }

            List<M1Document> docs = m1DocumentRepository.findByProjectId(project.getId());
            if (!docs.isEmpty()) {
                m1DocumentRepository.deleteAll(docs);
            }
            m1DocumentVersionRepository.deleteByProjectId(project.getId());

            List<M1FormSubmission> forms = m1FormSubmissionRepository.findByProjectIdOrderByUpdatedAtDesc(project.getId());
            if (!forms.isEmpty()) {
                m1FormSubmissionRepository.deleteAll(forms);
            }

            projectMemberRepository.deleteByProjectId(project.getId());
            projectPermissionRepository.deleteByProjectId(project.getId());
            projectAdminRepository.deleteByProjectId(project.getId());
            euEnvelopeRepository.deleteByProjectId(project.getId());
            projectSequenceRepository.deleteByProjectId(project.getId());
            projectRepository.delete(project);
        }

        req.setStatus("APPROVED");
        req.setReviewedByAdminId(admin.getId());
        req.setReviewedByAdminName(admin.getFullName());
        req.setReviewNote(body != null && body.reviewNote() != null && !body.reviewNote().isBlank() ? body.reviewNote().trim() : null);
        req.setReviewedAt(Instant.now());
        ProjectDeletionRequest saved = deletionRequestRepository.save(req);

        ProjectAuditLog audit = new ProjectAuditLog();
        audit.setProjectId(req.getProjectId());
        audit.setActionType("PROJECT_DELETED_APPROVED");
        audit.setDescription("Admin approved deletion of project " + req.getProjectName() + " (" + req.getProjectCode() + ") and removed Google Drive folder");
        audit.setPerformedBy(admin.getEmail());
        projectAuditLogRepository.save(audit);

        activityLogService.recordUserAction(admin, "PROJECT_DELETED", "ADMIN",
                "Approved deletion of project " + req.getProjectName() + " (" + req.getProjectCode() + ")",
                ActivityResult.SUCCESS);

        return saved;
    }

    @PostMapping("/{requestId}/reject")
    public ProjectDeletionRequest rejectDeletion(
            @AuthenticationPrincipal UserAccount admin,
            @PathVariable String requestId,
            @RequestBody(required = false) ReviewNoteRequest body) {

        ProjectDeletionRequest req = deletionRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Deletion request not found"));

        if (!"PENDING".equals(req.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Deletion request has already been " + req.getStatus().toLowerCase());
        }

        req.setStatus("REJECTED");
        req.setReviewedByAdminId(admin.getId());
        req.setReviewedByAdminName(admin.getFullName());
        req.setReviewNote(body != null && body.reviewNote() != null && !body.reviewNote().isBlank() ? body.reviewNote().trim() : null);
        req.setReviewedAt(Instant.now());
        ProjectDeletionRequest saved = deletionRequestRepository.save(req);

        ProjectAuditLog audit = new ProjectAuditLog();
        audit.setProjectId(req.getProjectId());
        audit.setActionType("PROJECT_DELETE_REJECTED");
        audit.setDescription("Admin rejected deletion request for project " + req.getProjectName() + " (" + req.getProjectCode() + ")");
        audit.setPerformedBy(admin.getEmail());
        projectAuditLogRepository.save(audit);

        return saved;
    }
}
