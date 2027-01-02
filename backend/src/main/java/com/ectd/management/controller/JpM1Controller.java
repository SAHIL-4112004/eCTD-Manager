package com.ectd.management.controller;

import com.ectd.management.domain.*;
import com.ectd.management.repository.*;
import com.ectd.management.service.ActivityLogService;
import com.ectd.management.service.DocumentStorageService;
import com.ectd.management.service.GoogleDriveStorageService;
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
@RequestMapping("/api/user/projects/{projectId}/m1-jp")
public class JpM1Controller {

    private static final long MAX_FILE_SIZE_BYTES = 50L * 1024 * 1024;

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final ProjectPermissionRepository projectPermissionRepository;
    private final JpM1ElementRepository elementRepository;
    private final M1DocumentRepository documentRepository;
    private final M1DocumentVersionRepository versionRepository;
    private final DocumentStorageService storageService;
    private final ActivityLogService activityLogService;

    public JpM1Controller(
            ProjectRepository projectRepository,
            ProjectMemberRepository projectMemberRepository,
            ProjectPermissionRepository projectPermissionRepository,
            JpM1ElementRepository elementRepository,
            M1DocumentRepository documentRepository,
            M1DocumentVersionRepository versionRepository,
            DocumentStorageService storageService,
            ActivityLogService activityLogService) {
        this.projectRepository = projectRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.projectPermissionRepository = projectPermissionRepository;
        this.elementRepository = elementRepository;
        this.documentRepository = documentRepository;
        this.versionRepository = versionRepository;
        this.storageService = storageService;
        this.activityLogService = activityLogService;
    }

    public record JpM1DocumentDto(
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
            M1DocumentStatus documentStatus,
            String sequenceNumber
    ) {
        public static JpM1DocumentDto from(M1Document d) {
            return new JpM1DocumentDto(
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
                    d.getDocumentStatus(),
                    d.getSequenceNumber()
            );
        }
    }

    public record JpM1ElementNodeDto(
            String ectdElementId,
            String sectionNumber,
            String displayLabel,
            String parentElementId,
            M1LeavesType leavesType,
            int sortOrder,
            String allowedFormats,
            M1DocumentStatus status,
            int documentCount,
            List<JpM1DocumentDto> documents
    ) {
    }

    public record JpM1TreeResponse(
            String projectId,
            String projectCode,
            String projectName,
            String templateName,
            String ectdVersion,
            String specificationLabel,
            String sequenceNumber,
            boolean googleDriveConfigured,
            int totalLeaves,
            int completedLeaves,
            int outstandingLeaves,
            List<JpM1ElementNodeDto> elements
    ) {
    }

    @GetMapping("/tree")
    public JpM1TreeResponse getTree(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId) {

        Project project = verifyJpProjectAccess(currentUser, projectId);
        List<JpM1Element> elements = elementRepository.findAllByOrderBySortOrderAsc();
        Map<String, List<M1Document>> docsByElement = documentRepository
                .findByProjectIdAndIsCurrentVersionTrueOrderByUploadedAtDesc(projectId)
                .stream()
                .filter(d -> "M1_JP".equals(d.getModuleId()))
                .collect(Collectors.groupingBy(M1Document::getEctdElementId));

        int totalLeaves = 0;
        int completedLeaves = 0;
        List<JpM1ElementNodeDto> nodes = new ArrayList<>();

        for (JpM1Element el : elements) {
            List<M1Document> docs = docsByElement.getOrDefault(el.getEctdElementId(), List.of());
            M1DocumentStatus status = docs.isEmpty() ? M1DocumentStatus.NOT_STARTED : docs.get(0).getDocumentStatus();

            if (el.getLeavesType() != M1LeavesType.NO) {
                totalLeaves++;
                if (status != M1DocumentStatus.NOT_STARTED) {
                    completedLeaves++;
                }
            }

            nodes.add(new JpM1ElementNodeDto(
                    el.getEctdElementId(),
                    el.getSectionNumber(),
                    el.getDisplayLabel(),
                    el.getParentElementId(),
                    el.getLeavesType(),
                    el.getSortOrder(),
                    el.getAllowedFormats(),
                    status,
                    docs.size(),
                    docs.stream().map(JpM1DocumentDto::from).toList()
            ));
        }

        boolean driveConfigured = storageService instanceof GoogleDriveStorageService gds
                && gds.isGoogleDriveConfigured();
        String ectdVersion = project.getEctdVersionSnapshot() != null ? project.getEctdVersionSnapshot() : "3.2.2";
        String specLabel = "4.0".equals(ectdVersion)
                ? "Japan eCTD v4.0 – Implementation Guide v1.6.0"
                : "Japan eCTD v3.2.2 – Regional Module 1";
        String seq = project.getJpSequenceNumber() != null && !project.getJpSequenceNumber().isBlank()
                ? project.getJpSequenceNumber()
                : "0000";

        return new JpM1TreeResponse(
                project.getId(),
                project.getProjectCode(),
                project.getProjectName(),
                project.getTemplateName(),
                ectdVersion,
                specLabel,
                seq,
                driveConfigured,
                totalLeaves,
                completedLeaves,
                totalLeaves - completedLeaves,
                nodes
        );
    }

    @PostMapping("/elements/{elementId}/upload")
    @ResponseStatus(HttpStatus.CREATED)
    public List<JpM1DocumentDto> uploadDocuments(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId,
            @PathVariable String elementId,
            @RequestParam("remark") String remark,
            @RequestParam("files") MultipartFile[] files) {

        String trimmedRemark = requireRemark(remark);
        Project project = verifyJpProjectAccess(currentUser, projectId);
        verifyWritePermission(currentUser, project, true);

        JpM1Element element = elementRepository.findById(elementId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Japan Module 1 element not found: " + elementId));

        if (element.getLeavesType() == M1LeavesType.NO) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Element " + elementId + " is a container section and does not accept direct file uploads");
        }
        if (files == null || files.length == 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please select at least one file");
        }

        List<String> folderHierarchy = buildJpFolderHierarchy(project, elementId);
        String seq = project.getJpSequenceNumber() != null && !project.getJpSequenceNumber().isBlank()
                ? project.getJpSequenceNumber()
                : "0000";
        List<JpM1DocumentDto> uploaded = new ArrayList<>();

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
            doc.setModuleId("M1_JP");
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
            doc.setDocumentStatus(M1DocumentStatus.UPLOADED);
            doc.setSequenceNumber(seq);

            M1Document saved = documentRepository.save(doc);

            M1DocumentVersion ver = new M1DocumentVersion();
            ver.setDocumentId(saved.getId());
            ver.setProjectId(projectId);
            ver.setEctdElementId(elementId);
            ver.setVersionNumber(1);
            ver.setOriginalFilename(originalName);
            ver.setStoredFilename(storedFilename);
            ver.setFileSize(file.getSize());
            ver.setGoogleDriveFileId(stored.fileId());
            ver.setUploadedByEmail(currentUser.getEmail());
            ver.setAction("UPLOADED");
            ver.setRemark(trimmedRemark);
            versionRepository.save(ver);

            activityLogService.recordDocumentAction(
                    currentUser, projectId, "M1_JP", elementId, saved.getId(),
                    "DOC_UPLOADED",
                    "Uploaded " + originalName + " to Japan " + elementId + " (v1, eCTD v" + project.getEctdVersionSnapshot() + ")",
                    "NOT_STARTED", M1DocumentStatus.UPLOADED.name(), trimmedRemark, ActivityResult.SUCCESS
            );
            uploaded.add(JpM1DocumentDto.from(saved));
        }

        return uploaded;
    }

    @PostMapping("/documents/{documentId}/replace")
    public JpM1DocumentDto replaceDocument(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId,
            @PathVariable String documentId,
            @RequestParam("remark") String remark,
            @RequestParam("file") MultipartFile file) {

        String trimmedRemark = requireRemark(remark);
        Project project = verifyJpProjectAccess(currentUser, projectId);
        verifyWritePermission(currentUser, project, true);

        M1Document existing = documentRepository.findById(documentId)
                .filter(d -> projectId.equals(d.getProjectId()) && "M1_JP".equals(d.getModuleId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));

        JpM1Element element = elementRepository.findById(existing.getEctdElementId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Japan Module 1 element not found"));

        validateFile(currentUser, element, file);
        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "document";
        String mime = file.getContentType() != null ? file.getContentType() : "application/octet-stream";
        int nextVersion = existing.getDocumentVersion() + 1;
        String storedFilename = "v" + nextVersion + "_" + originalName.replaceAll("[^a-zA-Z0-9._-]", "_");

        List<String> folderHierarchy = buildJpFolderHierarchy(project, element.getEctdElementId());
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
        replacement.setModuleId("M1_JP");
        replacement.setEctdElementId(existing.getEctdElementId());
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
        replacement.setSequenceNumber(existing.getSequenceNumber());

        M1Document saved = documentRepository.save(replacement);

        M1DocumentVersion ver = new M1DocumentVersion();
        ver.setDocumentId(saved.getId());
        ver.setProjectId(projectId);
        ver.setEctdElementId(existing.getEctdElementId());
        ver.setVersionNumber(nextVersion);
        ver.setOriginalFilename(originalName);
        ver.setStoredFilename(storedFilename);
        ver.setFileSize(file.getSize());
        ver.setGoogleDriveFileId(stored.fileId());
        ver.setUploadedByEmail(currentUser.getEmail());
        ver.setAction("REPLACED");
        ver.setRemark(trimmedRemark);
        versionRepository.save(ver);

        activityLogService.recordDocumentAction(
                currentUser, projectId, "M1_JP", existing.getEctdElementId(), saved.getId(),
                "DOC_REPLACED",
                "Replaced Japan document " + originalName + " for " + element.getEctdElementId() + " (v" + nextVersion + ")",
                existing.getDocumentStatus().name(), M1DocumentStatus.UPDATED.name(), trimmedRemark, ActivityResult.SUCCESS
        );

        return JpM1DocumentDto.from(saved);
    }

    @GetMapping("/documents/{documentId}/download")
    public ResponseEntity<byte[]> downloadDocument(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId,
            @PathVariable String documentId,
            @RequestParam(defaultValue = "false") boolean inline) {

        verifyJpProjectAccess(currentUser, projectId);
        M1Document doc = documentRepository.findById(documentId)
                .filter(d -> projectId.equals(d.getProjectId()) && "M1_JP".equals(d.getModuleId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));

        try {
            byte[] bytes = storageService.download(doc.getGoogleDriveFileId(), doc.getGoogleDriveFolderId());
            activityLogService.record(
                    currentUser, null, null, null,
                    inline ? "DOC_VIEWED" : "DOC_DOWNLOADED", "DOCUMENTS",
                    (inline ? "Previewed " : "Downloaded ") + doc.getOriginalFilename() + " (" + doc.getEctdElementId() + ")",
                    doc.getId(), null, ActivityResult.SUCCESS
            );
            String disp = inline ? "inline" : "attachment";
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, disp + "; filename=\"" + doc.getOriginalFilename() + "\"")
                    .contentType(MediaType.parseMediaType(doc.getMimeType()))
                    .body(bytes);
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Document binary not found in storage");
        }
    }

    @GetMapping("/documents/{documentId}/versions")
    public List<JpM1DocumentDto> getDocumentVersions(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId,
            @PathVariable String documentId) {

        verifyJpProjectAccess(currentUser, projectId);
        M1Document current = documentRepository.findById(documentId)
                .filter(d -> projectId.equals(d.getProjectId()) && "M1_JP".equals(d.getModuleId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));

        List<JpM1DocumentDto> chain = new ArrayList<>();
        M1Document cursor = current;
        while (cursor != null) {
            chain.add(JpM1DocumentDto.from(cursor));
            if (cursor.getPreviousVersionId() != null) {
                cursor = documentRepository.findById(cursor.getPreviousVersionId()).orElse(null);
            } else {
                cursor = null;
            }
        }
        return chain;
    }

    public record UpdateStatusRequest(
            @jakarta.validation.constraints.NotNull(message = "Review status is required") M1DocumentStatus status,
            @jakarta.validation.constraints.NotBlank(message = "Reason for Change / Remarks is required") String remark
    ) {
    }

    @PatchMapping("/documents/{documentId}/status")
    public JpM1DocumentDto updateDocumentStatus(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId,
            @PathVariable String documentId,
            @jakarta.validation.Valid @RequestBody UpdateStatusRequest body) {

        String trimmedRemark = requireRemark(body.remark());
        Project project = verifyJpProjectAccess(currentUser, projectId);
        verifyWritePermission(currentUser, project, true);

        M1Document doc = documentRepository.findById(documentId)
                .filter(d -> projectId.equals(d.getProjectId()) && "M1_JP".equals(d.getModuleId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));

        String prev = doc.getDocumentStatus().name();
        doc.setDocumentStatus(body.status());
        M1Document saved = documentRepository.save(doc);

        M1DocumentVersion ver = new M1DocumentVersion();
        ver.setDocumentId(saved.getId());
        ver.setProjectId(projectId);
        ver.setEctdElementId(doc.getEctdElementId());
        ver.setVersionNumber(doc.getDocumentVersion());
        ver.setOriginalFilename(doc.getOriginalFilename());
        ver.setStoredFilename(doc.getStoredFilename());
        ver.setFileSize(doc.getFileSize());
        ver.setGoogleDriveFileId(doc.getGoogleDriveFileId());
        ver.setUploadedByEmail(currentUser.getEmail());
        ver.setAction("STATUS_" + body.status().name());
        ver.setRemark(trimmedRemark);
        versionRepository.save(ver);

        activityLogService.recordDocumentAction(
                currentUser, projectId, "M1_JP", doc.getEctdElementId(), saved.getId(),
                "DOC_STATUS_CHANGED",
                "Updated Japan document " + doc.getOriginalFilename() + " status from " + prev + " to " + body.status().name(),
                prev, body.status().name(), trimmedRemark, ActivityResult.SUCCESS
        );

        return JpM1DocumentDto.from(saved);
    }

    @DeleteMapping("/documents/{documentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteDocument(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId,
            @PathVariable String documentId,
            @RequestParam("remark") String remark) {

        String trimmedRemark = requireRemark(remark);
        Project project = verifyJpProjectAccess(currentUser, projectId);
        verifyWritePermission(currentUser, project, false);

        M1Document doc = documentRepository.findById(documentId)
                .filter(d -> projectId.equals(d.getProjectId()) && "M1_JP".equals(d.getModuleId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));

        try {
            storageService.delete(doc.getGoogleDriveFileId(), doc.getGoogleDriveFolderId());
        } catch (IOException ignored) {
        }

        documentRepository.delete(doc);
        activityLogService.recordDocumentAction(
                currentUser, projectId, "M1_JP", doc.getEctdElementId(), doc.getId(),
                "DOC_DELETED",
                "Deleted Japan document " + doc.getOriginalFilename() + " from " + doc.getEctdElementId(),
                doc.getDocumentStatus().name(), "DELETED", trimmedRemark, ActivityResult.SUCCESS
        );
    }

    private String requireRemark(String remark) {
        if (remark == null || remark.trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reason for Change / Remarks is required");
        }
        return remark.trim();
    }

    private Project verifyJpProjectAccess(UserAccount user, String projectId) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));

        if (!"JP_PMDA".equals(project.getRegionCode())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Japan Module 1 is only available for Japan (PMDA) projects");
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

    private List<String> buildJpFolderHierarchy(Project project, String elementId) {
        Map<String, JpM1Element> byId = elementRepository.findAll()
                .stream()
                .collect(Collectors.toMap(JpM1Element::getEctdElementId, e -> e));

        LinkedList<String> elementChain = new LinkedList<>();
        String curr = elementId;
        while (curr != null) {
            elementChain.addFirst(curr);
            JpM1Element el = byId.get(curr);
            curr = el != null ? el.getParentElementId() : null;
        }

        String ectdVer = project.getEctdVersionSnapshot() != null ? "v" + project.getEctdVersionSnapshot() : "v3.2.2";
        String seq = project.getJpSequenceNumber() != null && !project.getJpSequenceNumber().isBlank()
                ? project.getJpSequenceNumber()
                : "0000";

        List<String> path = new ArrayList<>();
        path.add("Projects");
        path.add(project.getProjectCode());
        path.add("JP");
        path.add(ectdVer);
        path.add(seq);
        path.add("m1");
        path.add("jp");
        for (String id : elementChain) {
            if (!"m1-jp".equals(id)) {
                path.add(id);
            }
        }
        return path;
    }

    private void validateFile(UserAccount user, JpM1Element element, MultipartFile file) {
        if (file.isEmpty()) {
            logUploadFailure(user, element.getEctdElementId(), "Empty file rejected");
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Uploaded file cannot be empty");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            logUploadFailure(user, element.getEctdElementId(), "File exceeded 50MB limit");
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File size exceeds 50 MB limit");
        }
        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "";
        String ext = extractExtension(originalName);
        Set<String> allowed = Arrays.stream(element.getAllowedFormats().split(","))
                .map(String::trim)
                .map(String::toUpperCase)
                .collect(Collectors.toSet());
        if (!allowed.contains(ext)) {
            logUploadFailure(user, element.getEctdElementId(), "Unsupported file format: " + ext);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Unsupported file format ." + ext + ". Allowed: " + element.getAllowedFormats());
        }
    }

    private String extractExtension(String filename) {
        int idx = filename.lastIndexOf('.');
        return idx >= 0 ? filename.substring(idx + 1).trim().toUpperCase(Locale.ROOT) : "";
    }

    private void logUploadFailure(UserAccount user, String elementId, String detail) {
        activityLogService.record(
                user, null, null, null,
                "DOC_UPLOAD_FAILED", "DOCUMENTS",
                "Japan " + elementId + ": " + detail,
                null, null, ActivityResult.FAILURE
        );
    }
}
