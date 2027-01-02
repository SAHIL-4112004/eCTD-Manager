package com.ectd.management.controller;

import com.ectd.management.domain.*;
import com.ectd.management.repository.*;
import com.ectd.management.service.ActivityLogService;
import com.ectd.management.service.DocumentStorageService;
import com.ectd.management.service.GoogleDriveStorageService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/user/projects/{projectId}/m1-usa")
public class UsaM1Controller {

    private static final long MAX_FILE_SIZE_BYTES = 50L * 1024 * 1024;

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final ProjectPermissionRepository projectPermissionRepository;
    private final UsaM1ElementRepository elementRepository;
    private final M1DocumentRepository documentRepository;
    private final M1DocumentVersionRepository versionRepository;
    private final M1FormSubmissionRepository formRepository;
    private final DocumentStorageService storageService;
    private final ActivityLogService activityLogService;

    public UsaM1Controller(
            ProjectRepository projectRepository,
            ProjectMemberRepository projectMemberRepository,
            ProjectPermissionRepository projectPermissionRepository,
            UsaM1ElementRepository elementRepository,
            M1DocumentRepository documentRepository,
            M1DocumentVersionRepository versionRepository,
            M1FormSubmissionRepository formRepository,
            DocumentStorageService storageService,
            ActivityLogService activityLogService) {
        this.projectRepository = projectRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.projectPermissionRepository = projectPermissionRepository;
        this.elementRepository = elementRepository;
        this.documentRepository = documentRepository;
        this.versionRepository = versionRepository;
        this.formRepository = formRepository;
        this.storageService = storageService;
        this.activityLogService = activityLogService;
    }

    public record M1DocumentDto(
            String documentId,
            String ectdElementId,
            String originalFilename,
            String storedFilename,
            String mimeType,
            long fileSize,
            String googleDriveFileId,
            String googleDriveFolderId,
            String uploadedByName,
            Instant uploadedAt,
            int documentVersion,
            boolean isCurrentVersion,
            String previousVersionId,
            M1DocumentStatus documentStatus
    ) {
        public static M1DocumentDto from(M1Document d) {
            return new M1DocumentDto(
                    d.getId(),
                    d.getEctdElementId(),
                    d.getOriginalFilename(),
                    d.getStoredFilename(),
                    d.getMimeType(),
                    d.getFileSize(),
                    d.getGoogleDriveFileId(),
                    d.getGoogleDriveFolderId(),
                    d.getUploadedByName(),
                    d.getUploadedAt(),
                    d.getDocumentVersion(),
                    d.isCurrentVersion(),
                    d.getPreviousVersionId(),
                    d.getDocumentStatus()
            );
        }
    }

    public record M1ElementNodeDto(
            String ectdElementId,
            String displayLabel,
            String parentElementId,
            M1LeavesType leavesType,
            int sortOrder,
            String allowedFormats,
            M1DocumentStatus status,
            int documentCount,
            List<M1DocumentDto> documents,
            int formSubmissionsCount
    ) {
    }

    public record M1TreeResponse(
            String projectId,
            String projectCode,
            String projectName,
            boolean isDemo,
            boolean googleDriveConfigured,
            int totalLeaves,
            int completedLeaves,
            int outstandingLeaves,
            List<M1ElementNodeDto> elements,
            List<M1FormSubmission> formSubmissions
    ) {
    }

    public record FormSubmissionRequest(
            @NotBlank(message = "Form type is required") String formType,
            @NotBlank(message = "Form data is required") String formDataJson
    ) {
    }

    @GetMapping("/tree")
    public M1TreeResponse getTree(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId) {

        Project project = verifyUsaProjectAccess(currentUser, projectId);
        List<UsaM1Element> elements = elementRepository.findAllByOrderBySortOrderAsc();
        Map<String, List<M1Document>> docsByElement = documentRepository
                .findByProjectIdAndIsCurrentVersionTrueOrderByUploadedAtDesc(projectId)
                .stream()
                .collect(Collectors.groupingBy(M1Document::getEctdElementId));
        List<M1FormSubmission> forms = formRepository.findByProjectIdOrderByUpdatedAtDesc(projectId);

        int totalLeaves = 0;
        int completedLeaves = 0;
        List<M1ElementNodeDto> nodes = new ArrayList<>();

        for (UsaM1Element el : elements) {
            List<M1Document> docs = docsByElement.getOrDefault(el.getEctdElementId(), List.of());
            int formCount = "m1-1-forms".equals(el.getEctdElementId()) ? forms.size() : 0;

            M1DocumentStatus status = M1DocumentStatus.NOT_STARTED;
            if (!docs.isEmpty()) {
                status = docs.get(0).getDocumentStatus();
            } else if (formCount > 0) {
                status = forms.get(0).getStatus();
            }

            if (el.getLeavesType() != M1LeavesType.NO) {
                totalLeaves++;
                if (status != M1DocumentStatus.NOT_STARTED) {
                    completedLeaves++;
                }
            }

            nodes.add(new M1ElementNodeDto(
                    el.getEctdElementId(),
                    el.getDisplayLabel(),
                    el.getParentElementId(),
                    el.getLeavesType(),
                    el.getSortOrder(),
                    el.getAllowedFormats(),
                    status,
                    docs.size(),
                    docs.stream().map(M1DocumentDto::from).toList(),
                    formCount
            ));
        }

        boolean driveConfigured = storageService instanceof GoogleDriveStorageService gds
                && gds.isGoogleDriveConfigured();

        return new M1TreeResponse(
                project.getId(),
                project.getProjectCode(),
                project.getProjectName(),
                project.isDemo(),
                driveConfigured,
                totalLeaves,
                completedLeaves,
                totalLeaves - completedLeaves,
                nodes,
                forms
        );
    }

    @PostMapping("/elements/{elementId}/upload")
    public List<M1DocumentDto> uploadMultiple(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId,
            @PathVariable String elementId,
            @RequestParam("remark") String remark,
            @RequestParam("files") MultipartFile[] files) {

        String trimmedRemark = requireRemark(remark);
        Project project = verifyUsaProjectAccess(currentUser, projectId);
        verifyWritePermission(currentUser, project, true);

        UsaM1Element element = elementRepository.findById(elementId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "eCTD element not found"));

        if (element.getLeavesType() == M1LeavesType.NO) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot upload directly to a container (Leaves = No) element");
        }

        if (files == null || files.length == 0) {
            logUploadFailure(currentUser, elementId, "No files selected");
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please select at least one file");
        }

        List<String> folderHierarchy = buildFolderHierarchy(project.getProjectCode(), elementId);
        List<M1DocumentDto> uploaded = new ArrayList<>();

        for (MultipartFile file : files) {
            validateFile(currentUser, element, file);
            String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "document";
            String mime = file.getContentType() != null ? file.getContentType() : "application/octet-stream";
            String storedFilename = UUID.randomUUID().toString().substring(0, 8) + "_" + originalName.replaceAll("[^a-zA-Z0-9._-]", "_");

            DocumentStorageService.StoredFileResult stored;
            try {
                stored = storageService.upload(folderHierarchy, storedFilename, file.getBytes(), mime);
            } catch (IOException ex) {
                logUploadFailure(currentUser, elementId, "Storage upload error: " + ex.getMessage());
                throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store document " + originalName);
            }

            M1Document doc = new M1Document();
            doc.setProjectId(projectId);
            doc.setModuleId("M1_USA");
            doc.setEctdElementId(elementId);
            doc.setOriginalFilename(originalName);
            doc.setStoredFilename(storedFilename);
            doc.setMimeType(mime);
            doc.setFileSize(file.getSize());
            doc.setGoogleDriveFileId(stored.fileId());
            doc.setGoogleDriveFolderId(stored.folderId());
            doc.setUploadedByUserId(currentUser.getId());
            doc.setUploadedByName(currentUser.getFullName());
            doc.setUploadedAt(Instant.now());
            doc.setDocumentVersion(1);
            doc.setCurrentVersion(true);
            doc.setPreviousVersionId(null);
            doc.setDocumentStatus(M1DocumentStatus.UPLOADED);

            M1Document saved = documentRepository.save(doc);

            recordVersionRow(saved, currentUser, "UPLOADED", trimmedRemark);

            activityLogService.recordDocumentAction(
                    currentUser, projectId, "M1_USA", elementId, saved.getId(),
                    "DOC_UPLOADED",
                    "Uploaded " + originalName + " for " + elementId + " (v1)",
                    "NOT_STARTED", M1DocumentStatus.UPLOADED.name(), trimmedRemark, ActivityResult.SUCCESS
            );

            uploaded.add(M1DocumentDto.from(saved));
        }

        return uploaded;
    }

    @PostMapping("/documents/{documentId}/replace")
    public M1DocumentDto replaceDocument(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId,
            @PathVariable String documentId,
            @RequestParam("remark") String remark,
            @RequestParam("file") MultipartFile file) {

        String trimmedRemark = requireRemark(remark);
        Project project = verifyUsaProjectAccess(currentUser, projectId);
        verifyWritePermission(currentUser, project, true);

        M1Document existing = documentRepository.findById(documentId)
                .filter(d -> d.getProjectId().equals(projectId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));

        UsaM1Element element = elementRepository.findById(existing.getEctdElementId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "eCTD element not found"));

        validateFile(currentUser, element, file);
        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "document";
        String mime = file.getContentType() != null ? file.getContentType() : "application/octet-stream";
        int nextVersion = existing.getDocumentVersion() + 1;
        String storedFilename = "v" + nextVersion + "_" + originalName.replaceAll("[^a-zA-Z0-9._-]", "_");

        List<String> folderHierarchy = buildFolderHierarchy(project.getProjectCode(), element.getEctdElementId());
        DocumentStorageService.StoredFileResult stored;
        try {
            stored = storageService.upload(folderHierarchy, storedFilename, file.getBytes(), mime);
        } catch (IOException ex) {
            logUploadFailure(currentUser, element.getEctdElementId(), "Storage upload error: " + ex.getMessage());
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store replacement document");
        }

        existing.setCurrentVersion(false);
        documentRepository.save(existing);

        M1Document replacement = new M1Document();
        replacement.setProjectId(projectId);
        replacement.setModuleId("M1_USA");
        replacement.setEctdElementId(element.getEctdElementId());
        replacement.setOriginalFilename(originalName);
        replacement.setStoredFilename(storedFilename);
        replacement.setMimeType(mime);
        replacement.setFileSize(file.getSize());
        replacement.setGoogleDriveFileId(stored.fileId());
        replacement.setGoogleDriveFolderId(stored.folderId());
        replacement.setUploadedByUserId(currentUser.getId());
        replacement.setUploadedByName(currentUser.getFullName());
        replacement.setUploadedAt(Instant.now());
        replacement.setDocumentVersion(nextVersion);
        replacement.setCurrentVersion(true);
        replacement.setPreviousVersionId(existing.getId());
        replacement.setDocumentStatus(M1DocumentStatus.UPDATED);

        M1Document saved = documentRepository.save(replacement);
        recordVersionRow(saved, currentUser, "REPLACED", trimmedRemark);

        activityLogService.recordDocumentAction(
                currentUser, projectId, "M1_USA", element.getEctdElementId(), saved.getId(),
                "DOC_REPLACED",
                "Replaced " + existing.getOriginalFilename() + " with " + originalName + " (v" + nextVersion + ") in " + element.getEctdElementId(),
                existing.getDocumentStatus().name(), M1DocumentStatus.UPDATED.name(), trimmedRemark, ActivityResult.SUCCESS
        );

        return M1DocumentDto.from(saved);
    }

    @GetMapping("/documents/{documentId}/download")
    public ResponseEntity<byte[]> downloadDocument(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId,
            @PathVariable String documentId,
            @RequestParam(defaultValue = "false") boolean inline) {

        verifyUsaProjectAccess(currentUser, projectId);
        M1Document doc = documentRepository.findById(documentId)
                .filter(d -> d.getProjectId().equals(projectId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));

        try {
            byte[] bytes = storageService.download(doc.getGoogleDriveFileId(), doc.getGoogleDriveFolderId());
            activityLogService.record(
                    currentUser, null, null, null,
                    inline ? "DOC_VIEWED" : "DOC_DOWNLOADED", "DOCUMENTS",
                    (inline ? "Previewed " : "Downloaded ") + doc.getOriginalFilename() + " (v" + doc.getDocumentVersion() + ") in " + doc.getEctdElementId(),
                    doc.getId(), null, ActivityResult.SUCCESS
            );
            String disposition = (inline ? "inline" : "attachment") + "; filename=\"" + doc.getOriginalFilename() + "\"";
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, disposition)
                    .contentType(MediaType.parseMediaType(doc.getMimeType()))
                    .body(bytes);
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Stored file could not be retrieved");
        }
    }

    @GetMapping("/documents/{documentId}/versions")
    public List<M1DocumentDto> getDocumentVersions(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId,
            @PathVariable String documentId) {

        verifyUsaProjectAccess(currentUser, projectId);
        List<M1DocumentDto> history = new ArrayList<>();
        String cursor = documentId;
        int guard = 0;
        while (cursor != null && guard < 100) {
            M1Document doc = documentRepository.findById(cursor)
                    .filter(d -> d.getProjectId().equals(projectId))
                    .orElse(null);
            if (doc == null) break;
            history.add(M1DocumentDto.from(doc));
            cursor = doc.getPreviousVersionId();
            guard++;
        }
        return history;
    }

    public record UpdateStatusRequest(
            @jakarta.validation.constraints.NotNull(message = "Review status is required") M1DocumentStatus status,
            @NotBlank(message = "Reason for Change / Remarks is required") String remark
    ) {
    }

    @PatchMapping("/documents/{documentId}/status")
    public M1DocumentDto updateDocumentStatus(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId,
            @PathVariable String documentId,
            @Valid @RequestBody UpdateStatusRequest body) {

        String trimmedRemark = requireRemark(body.remark());
        Project project = verifyUsaProjectAccess(currentUser, projectId);
        verifyReviewPermission(currentUser, project);

        M1Document doc = documentRepository.findById(documentId)
                .filter(d -> d.getProjectId().equals(projectId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));

        String prev = doc.getDocumentStatus().name();
        doc.setDocumentStatus(body.status());
        M1Document saved = documentRepository.save(doc);

        recordVersionRow(saved, currentUser, "STATUS_" + body.status().name(), trimmedRemark);

        activityLogService.recordDocumentAction(
                currentUser, projectId, "M1_USA", doc.getEctdElementId(), saved.getId(),
                "DOC_STATUS_CHANGED",
                "Updated review status of " + doc.getOriginalFilename() + " from " + prev + " to " + body.status().name(),
                prev, body.status().name(), trimmedRemark, ActivityResult.SUCCESS
        );

        return M1DocumentDto.from(saved);
    }

    @DeleteMapping("/documents/{documentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteDocument(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId,
            @PathVariable String documentId,
            @RequestParam("remark") String remark) {

        String trimmedRemark = requireRemark(remark);
        Project project = verifyUsaProjectAccess(currentUser, projectId);
        verifyWritePermission(currentUser, project, false);

        M1Document doc = documentRepository.findById(documentId)
                .filter(d -> d.getProjectId().equals(projectId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));

        try {
            storageService.delete(doc.getGoogleDriveFileId(), doc.getGoogleDriveFolderId());
        } catch (IOException ignored) {
        }

        recordVersionRow(doc, currentUser, "REMOVED", trimmedRemark);

        activityLogService.recordDocumentAction(
                currentUser, projectId, "M1_USA", doc.getEctdElementId(), doc.getId(),
                "DOC_DELETED",
                "Removed " + doc.getOriginalFilename() + " (v" + doc.getDocumentVersion() + ") from " + doc.getEctdElementId(),
                doc.getDocumentStatus().name(), "DELETED", trimmedRemark, ActivityResult.SUCCESS
        );

        doc.setCurrentVersion(false);
        documentRepository.save(doc);
    }

    @PostMapping("/forms")
    @ResponseStatus(HttpStatus.CREATED)
    public M1FormSubmission submitForm(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId,
            @Valid @RequestBody FormSubmissionRequest req) {

        Project project = verifyUsaProjectAccess(currentUser, projectId);
        verifyWritePermission(currentUser, project, true);

        M1FormSubmission sub = new M1FormSubmission();
        sub.setProjectId(projectId);
        sub.setEctdElementId("m1-1-forms");
        sub.setFormType(req.formType().trim());
        sub.setFormDataJson(req.formDataJson().trim());
        sub.setStatus(M1DocumentStatus.UPLOADED);
        sub.setSubmittedByEmail(currentUser.getEmail());
        M1FormSubmission saved = formRepository.save(sub);

        activityLogService.recordUserAction(
                currentUser,
                "M1_FORM_SUBMITTED",
                "ECTD",
                "Submitted " + saved.getFormType() + " in m1-1-forms for project " + project.getProjectCode(),
                ActivityResult.SUCCESS
        );
        return saved;
    }

    private String validateFile(UserAccount currentUser, UsaM1Element element, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            logUploadFailure(currentUser, element.getEctdElementId(), "Empty file uploaded");
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File cannot be empty");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            logUploadFailure(currentUser, element.getEctdElementId(), "File exceeds 50MB limit");
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File exceeds maximum allowed size of 50 MB");
        }
        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "document";
        String ext = extractExtension(originalName);
        List<String> allowed = Arrays.stream(element.getAllowedFormats().split(","))
                .map(s -> s.trim().toUpperCase())
                .toList();
        if (!allowed.contains(ext)) {
            logUploadFailure(currentUser, element.getEctdElementId(), "Unsupported file format: " + ext);
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unsupported file format ." + ext + ". Allowed formats: " + element.getAllowedFormats()
            );
        }
        String mime = file.getContentType() != null ? file.getContentType() : "application/octet-stream";
        if (!isAllowedMime(ext, mime)) {
            logUploadFailure(currentUser, element.getEctdElementId(), "MIME type mismatch: " + mime);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File MIME type (" + mime + ") does not match ." + ext);
        }
        return ext;
    }

    private String requireRemark(String remark) {
        if (remark == null || remark.trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reason for Change / Remarks is required");
        }
        return remark.trim();
    }

    private void verifyReviewPermission(UserAccount user, Project project) {
        if (project.getCreatedByUserId().equals(user.getId())
                || project.getDefaultAdminId().equals(user.getId())) {
            return;
        }
        ProjectPermission perm = projectPermissionRepository.findByProjectIdAndUserId(project.getId(), user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "No review permission on this project"));
        if (!perm.isCanValidate() && !perm.isCanEdit()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have review/validation permission");
        }
    }

    private void recordVersionRow(M1Document doc, UserAccount user, String action, String remark) {
        M1DocumentVersion ver = new M1DocumentVersion();
        ver.setDocumentId(doc.getId());
        ver.setProjectId(doc.getProjectId());
        ver.setEctdElementId(doc.getEctdElementId());
        ver.setVersionNumber(doc.getDocumentVersion());
        ver.setOriginalFilename(doc.getOriginalFilename());
        ver.setStoredFilename(doc.getStoredFilename());
        ver.setMimeType(doc.getMimeType());
        ver.setFileSize(doc.getFileSize());
        ver.setGoogleDriveFileId(doc.getGoogleDriveFileId());
        ver.setUploadedByEmail(user.getEmail());
        ver.setAction(action);
        ver.setRemark(remark);
        versionRepository.save(ver);
    }

    private Project verifyUsaProjectAccess(UserAccount user, String projectId) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));

        if (!"US_FDA".equals(project.getRegionCode())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This project is not configured for USA (FDA) Module 1");
        }

        boolean hasAccess = project.getCreatedByUserId().equals(user.getId())
                || project.getDefaultAdminId().equals(user.getId())
                || projectMemberRepository.existsByProjectIdAndUserId(projectId, user.getId())
                || projectPermissionRepository.existsByProjectIdAndUserId(projectId, user.getId());

        if (!hasAccess) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this project");
        }
        return project;
    }

    private void verifyWritePermission(UserAccount user, Project project, boolean isUpload) {
        if (project.getCreatedByUserId().equals(user.getId())
                || project.getDefaultAdminId().equals(user.getId())) {
            return;
        }
        ProjectPermission perm = projectPermissionRepository.findByProjectIdAndUserId(project.getId(), user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "No write permission on this project"));
        if (isUpload && !perm.isCanManageDocs() && !perm.isCanEdit()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have upload/edit permission");
        }
        if (!isUpload && !perm.isCanEdit()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have delete permission");
        }
    }

    private List<String> buildFolderHierarchy(String projectCode, String elementId) {
        Map<String, UsaM1Element> byId = elementRepository.findAll()
                .stream()
                .collect(Collectors.toMap(UsaM1Element::getEctdElementId, e -> e));

        LinkedList<String> elementChain = new LinkedList<>();
        String curr = elementId;
        while (curr != null) {
            elementChain.addFirst(curr);
            UsaM1Element el = byId.get(curr);
            curr = el != null ? el.getParentElementId() : null;
        }

        List<String> path = new ArrayList<>();
        path.add("Projects");
        path.add(projectCode);
        path.add("USA");
        path.add("Module_1");
        path.addAll(elementChain);
        return path;
    }

    private String extractExtension(String filename) {
        int idx = filename.lastIndexOf('.');
        return idx >= 0 ? filename.substring(idx + 1).trim().toUpperCase() : "";
    }

    private boolean isAllowedMime(String ext, String mime) {
        String m = mime.toLowerCase();
        if ("PDF".equals(ext)) {
            return m.contains("pdf") || m.equals("application/octet-stream");
        }
        if ("XML".equals(ext)) {
            return m.contains("xml") || m.equals("text/plain") || m.equals("application/octet-stream");
        }
        return true;
    }

    private void logUploadFailure(UserAccount user, String elementId, String reason) {
        activityLogService.recordUserAction(
                user,
                "DOC_UPLOAD_FAILED",
                "DOCUMENTS",
                "Upload failed for " + elementId + ": " + reason,
                ActivityResult.FAILURE
        );
    }
}
