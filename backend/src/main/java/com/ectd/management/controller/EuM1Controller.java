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
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/user/projects/{projectId}/m1-eu")
public class EuM1Controller {

    private static final long MAX_FILE_SIZE_BYTES = 50L * 1024 * 1024;
    private static final int MAX_FILENAME_LENGTH = 64;
    private static final int MAX_EU_PATH_LENGTH = 180;

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final ProjectPermissionRepository projectPermissionRepository;
    private final EuM1ElementRepository elementRepository;
    private final EuEnvelopeRepository envelopeRepository;
    private final M1DocumentRepository documentRepository;
    private final M1DocumentVersionRepository versionRepository;
    private final DocumentStorageService storageService;
    private final ActivityLogService activityLogService;

    public EuM1Controller(
            ProjectRepository projectRepository,
            ProjectMemberRepository projectMemberRepository,
            ProjectPermissionRepository projectPermissionRepository,
            EuM1ElementRepository elementRepository,
            EuEnvelopeRepository envelopeRepository,
            M1DocumentRepository documentRepository,
            M1DocumentVersionRepository versionRepository,
            DocumentStorageService storageService,
            ActivityLogService activityLogService) {
        this.projectRepository = projectRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.projectPermissionRepository = projectPermissionRepository;
        this.elementRepository = elementRepository;
        this.envelopeRepository = envelopeRepository;
        this.documentRepository = documentRepository;
        this.versionRepository = versionRepository;
        this.storageService = storageService;
        this.activityLogService = activityLogService;
    }

    public record EuM1DocumentDto(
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
            String countryCode,
            String languageCode,
            String pidocType,
            String checksum,
            String checksumType,
            String sequenceNumber,
            String leafOperation,
            String leafTitle
    ) {
        public static EuM1DocumentDto from(M1Document d) {
            return new EuM1DocumentDto(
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
                    d.getCountryCode(),
                    d.getLanguageCode(),
                    d.getPidocType(),
                    d.getChecksum(),
                    d.getChecksumType(),
                    d.getSequenceNumber(),
                    d.getLeafOperation(),
                    d.getLeafTitle()
            );
        }
    }

    public record EuM1ElementNodeDto(
            String elementKey,
            String sectionNumber,
            String displayLabel,
            String xmlElementName,
            String parentKey,
            String folderPath,
            String filePattern,
            M1LeavesType leavesType,
            boolean mandatory,
            boolean countryRequired,
            boolean languageRequired,
            boolean pidocRequired,
            String notes,
            int sortOrder,
            String allowedFormats,
            M1DocumentStatus status,
            int documentCount,
            List<EuM1DocumentDto> documents
    ) {
    }

    public record EuM1TreeResponse(
            String projectId,
            String projectCode,
            String projectName,
            boolean googleDriveConfigured,
            String specVersion,
            String ectdVersion,
            String dtdVersion,
            String defaultSequence,
            int totalLeaves,
            int completedLeaves,
            int outstandingLeaves,
            boolean coverLetterMissing,
            List<EuM1ElementNodeDto> elements,
            List<EuEnvelope> envelopes
    ) {
    }

    public record EuEnvelopeRequest(
            @NotBlank(message = "Receiving country is required") String country,
            @NotBlank(message = "Regulatory agency is required") String agencyCode,
            @NotBlank(message = "Procedure type is required") String procedureType,
            @NotBlank(message = "Submission type is required") String submissionType,
            String submissionMode,
            String submissionNumber,
            @NotBlank(message = "Procedure tracking number is required") String procedureTrackingNumber,
            @NotBlank(message = "Submission unit type is required") String submissionUnitType,
            @NotBlank(message = "Applicant is required") String applicant,
            @NotBlank(message = "Product invented name is required") String inventedName,
            String inn,
            @NotBlank(message = "Sequence number is required") String sequence,
            @NotBlank(message = "Related sequence is required") String relatedSequence,
            String submissionDescription
    ) {
    }

    @GetMapping("/tree")
    public EuM1TreeResponse getTree(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId) {

        Project project = verifyEuProjectAccess(currentUser, projectId);
        List<EuM1Element> elements = elementRepository.findAllByOrderBySortOrderAsc();
        List<EuEnvelope> envelopes = envelopeRepository.findByProjectIdOrderByCountryAsc(projectId);

        Map<String, List<M1Document>> docsByElement = documentRepository
                .findByProjectIdAndIsCurrentVersionTrueOrderByUploadedAtDesc(projectId)
                .stream()
                .filter(d -> "M1_EU".equals(d.getModuleId()))
                .collect(Collectors.groupingBy(M1Document::getEctdElementId));

        int totalLeaves = 0;
        int completedLeaves = 0;
        boolean coverLetterMissing = true;
        List<EuM1ElementNodeDto> nodes = new ArrayList<>();

        for (EuM1Element el : elements) {
            List<M1Document> docs = docsByElement.getOrDefault(el.getElementKey(), List.of());
            M1DocumentStatus status = docs.isEmpty() ? M1DocumentStatus.NOT_STARTED : docs.get(0).getDocumentStatus();

            if ("m1-0-cover".equals(el.getElementKey()) && !docs.isEmpty()) {
                coverLetterMissing = false;
            }

            if (el.getLeavesType() != M1LeavesType.NO) {
                totalLeaves++;
                if (status != M1DocumentStatus.NOT_STARTED) {
                    completedLeaves++;
                }
            }

            nodes.add(new EuM1ElementNodeDto(
                    el.getElementKey(),
                    el.getSectionNumber(),
                    el.getDisplayLabel(),
                    el.getXmlElementName(),
                    el.getParentKey(),
                    el.getFolderPath(),
                    el.getFilePattern(),
                    el.getLeavesType(),
                    el.isMandatory(),
                    el.isCountryRequired(),
                    el.isLanguageRequired(),
                    el.isPidocRequired(),
                    el.getNotes(),
                    el.getSortOrder(),
                    el.getAllowedFormats(),
                    status,
                    docs.size(),
                    docs.stream().map(EuM1DocumentDto::from).toList()
            ));
        }

        boolean driveConfigured = storageService instanceof GoogleDriveStorageService gds
                && gds.isGoogleDriveConfigured();
        String defaultSeq = envelopes.isEmpty() ? "0000" : envelopes.get(0).getSequence();

        return new EuM1TreeResponse(
                project.getId(),
                project.getProjectCode(),
                project.getProjectName(),
                driveConfigured,
                "3.1.1",
                "3.2.2",
                "3.1",
                defaultSeq,
                totalLeaves,
                completedLeaves,
                totalLeaves - completedLeaves,
                coverLetterMissing,
                nodes,
                envelopes
        );
    }

    @PostMapping("/envelopes")
    public EuEnvelope saveEnvelope(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId,
            @Valid @RequestBody EuEnvelopeRequest req) {

        verifyEuProjectAccess(currentUser, projectId);
        verifyUploadPermission(currentUser, projectId);

        String country = req.country().trim().toLowerCase(Locale.ROOT);
        if ("common".equals(country)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "\"common\" cannot be used as the envelope country");
        }
        String seq = req.sequence().trim();
        String relSeq = req.relatedSequence().trim();
        if (!seq.matches("\\d{4}") || !relSeq.matches("\\d{4}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Sequence and Related Sequence must be 4-digit numbers (e.g. 0000)");
        }

        List<EuEnvelope> existingAll = envelopeRepository.findByProjectIdOrderByCountryAsc(projectId);
        String sharedUuid = existingAll.isEmpty()
                ? UUID.randomUUID().toString()
                : existingAll.get(0).getEnvelopeIdentifier();

        EuEnvelope env = envelopeRepository.findByProjectIdAndCountryIgnoreCase(projectId, country)
                .orElseGet(EuEnvelope::new);
        env.setProjectId(projectId);
        env.setEnvelopeIdentifier(sharedUuid);
        env.setCountry(country);
        env.setAgencyCode(req.agencyCode().trim());
        env.setProcedureType(req.procedureType().trim());
        env.setSubmissionType(req.submissionType().trim());
        env.setSubmissionMode(req.submissionMode() != null && !req.submissionMode().isBlank() ? req.submissionMode().trim() : null);
        env.setSubmissionNumber(req.submissionNumber() != null && !req.submissionNumber().isBlank() ? req.submissionNumber().trim() : null);
        env.setProcedureTrackingNumber(req.procedureTrackingNumber().trim());
        env.setSubmissionUnitType(req.submissionUnitType().trim());
        env.setApplicant(req.applicant().trim());
        env.setInventedName(req.inventedName().trim());
        env.setInn(req.inn() != null && !req.inn().isBlank() ? req.inn().trim() : null);
        env.setSequence(seq);
        env.setRelatedSequence(relSeq);
        env.setSubmissionDescription(req.submissionDescription() != null && !req.submissionDescription().isBlank()
                ? req.submissionDescription().trim() : null);
        env.setUpdatedByEmail(currentUser.getEmail());
        env.setUpdatedAt(Instant.now());

        EuEnvelope saved = envelopeRepository.save(env);
        activityLogService.recordUserAction(currentUser, "EU_ENVELOPE_SAVED", "ECTD",
                "Saved EU envelope for country=" + country + ", sequence=" + seq + " in project " + projectId,
                ActivityResult.SUCCESS);
        return saved;
    }

    @DeleteMapping("/envelopes/{envelopeId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteEnvelope(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId,
            @PathVariable String envelopeId) {
        verifyEuProjectAccess(currentUser, projectId);
        verifyUploadPermission(currentUser, projectId);
        EuEnvelope env = envelopeRepository.findById(envelopeId)
                .filter(e -> projectId.equals(e.getProjectId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "EU envelope not found"));
        envelopeRepository.delete(env);
    }

    @PostMapping("/elements/{elementKey}/upload")
    @ResponseStatus(HttpStatus.CREATED)
    public List<EuM1DocumentDto> uploadDocuments(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId,
            @PathVariable String elementKey,
            @RequestParam(required = false) String countryCode,
            @RequestParam(required = false) String languageCode,
            @RequestParam(required = false) String pidocType,
            @RequestParam(required = false) String leafTitle,
            @RequestParam(defaultValue = "0000") String sequenceNumber,
            @RequestParam("remark") String remark,
            @RequestParam("files") MultipartFile[] files) {

        String trimmedRemark = requireRemark(remark);
        Project project = verifyEuProjectAccess(currentUser, projectId);
        verifyUploadPermission(currentUser, projectId);

        EuM1Element element = elementRepository.findById(elementKey)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "EU Module 1 element not found: " + elementKey));

        if (element.getLeavesType() == M1LeavesType.NO) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Section " + element.getSectionNumber() + " is a heading only and does not accept files");
        }
        if (files == null || files.length == 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please select at least one file");
        }

        String cc = normalizeCode(countryCode);
        String ll = normalizeCode(languageCode);
        String pidoc = normalizeCode(pidocType);
        String seq = (sequenceNumber != null && sequenceNumber.trim().matches("\\d{4}")) ? sequenceNumber.trim() : "0000";

        if (element.isCountryRequired() && cc == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Receiving country code (CC) is required for section " + element.getSectionNumber());
        }
        if (element.isLanguageRequired() && ll == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Language code (LL) is required for section " + element.getSectionNumber());
        }
        if (element.isPidocRequired() && pidoc == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "PI document code (PIDOC) is required for section " + element.getSectionNumber());
        }

        List<String> folderHierarchy = buildEuFolderHierarchy(project.getProjectCode(), seq, element, cc, ll);
        List<EuM1DocumentDto> uploaded = new ArrayList<>();

        for (MultipartFile file : files) {
            validateFile(currentUser, element, file);
            String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "document.pdf";
            String sanitizedLower = sanitizeEuFilename(originalName, element, cc, pidoc);
            if (sanitizedLower.length() > MAX_FILENAME_LENGTH) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "EU filename must not exceed 64 characters (" + sanitizedLower + ")");
            }

            String relativeEuPath = seq + "/m1/eu/" + element.getFolderPath()
                    + (cc != null && element.isCountryRequired() ? "/" + cc : "")
                    + (ll != null && element.isLanguageRequired() ? "/" + ll : "")
                    + "/" + sanitizedLower;
            if (relativeEuPath.length() > MAX_EU_PATH_LENGTH) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "EU path from sequence folder exceeds 180 characters (" + relativeEuPath.length() + ")");
            }

            byte[] bytes;
            try {
                bytes = file.getBytes();
            } catch (IOException ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Could not read uploaded file " + originalName);
            }
            String md5 = computeMd5Hex(bytes);
            String mime = file.getContentType() != null ? file.getContentType() : "application/pdf";

            DocumentStorageService.StoredFileResult stored;
            try {
                stored = storageService.upload(folderHierarchy, sanitizedLower, bytes, mime);
            } catch (IOException ex) {
                logUploadFailure(currentUser, elementKey, "Storage upload error: " + ex.getMessage());
                throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store document " + originalName);
            }

            M1Document doc = new M1Document();
            doc.setProjectId(projectId);
            doc.setModuleId("M1_EU");
            doc.setEctdElementId(elementKey);
            doc.setOriginalFilename(originalName);
            doc.setStoredFilename(sanitizedLower);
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
            doc.setCountryCode(cc);
            doc.setLanguageCode(ll);
            doc.setPidocType(pidoc);
            doc.setChecksum(md5);
            doc.setChecksumType("md5");
            doc.setSequenceNumber(seq);
            doc.setLeafOperation("new");
            doc.setLeafTitle(leafTitle != null && !leafTitle.isBlank() ? leafTitle.trim() : element.getDisplayLabel());

            M1Document saved = documentRepository.save(doc);

            M1DocumentVersion ver = new M1DocumentVersion();
            ver.setDocumentId(saved.getId());
            ver.setProjectId(projectId);
            ver.setEctdElementId(elementKey);
            ver.setVersionNumber(1);
            ver.setOriginalFilename(originalName);
            ver.setStoredFilename(sanitizedLower);
            ver.setFileSize(file.getSize());
            ver.setGoogleDriveFileId(stored.fileId());
            ver.setUploadedByEmail(currentUser.getEmail());
            ver.setAction("UPLOADED");
            ver.setRemark(trimmedRemark);
            versionRepository.save(ver);

            activityLogService.recordDocumentAction(
                    currentUser, projectId, "M1_EU", elementKey, saved.getId(),
                    "DOC_UPLOADED",
                    "Uploaded " + sanitizedLower + " (MD5: " + md5 + ") to EU " + element.getSectionNumber() + " (" + element.getXmlElementName() + ")",
                    "NOT_STARTED", M1DocumentStatus.UPLOADED.name(), trimmedRemark, ActivityResult.SUCCESS
            );
            uploaded.add(EuM1DocumentDto.from(saved));
        }

        return uploaded;
    }

    @PostMapping("/documents/{documentId}/replace")
    public EuM1DocumentDto replaceDocument(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId,
            @PathVariable String documentId,
            @RequestParam("remark") String remark,
            @RequestParam("file") MultipartFile file) {

        String trimmedRemark = requireRemark(remark);
        Project project = verifyEuProjectAccess(currentUser, projectId);
        verifyUploadPermission(currentUser, projectId);

        M1Document existing = documentRepository.findById(documentId)
                .filter(d -> projectId.equals(d.getProjectId()) && "M1_EU".equals(d.getModuleId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));

        EuM1Element element = elementRepository.findById(existing.getEctdElementId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "EU Module 1 element not found"));

        validateFile(currentUser, element, file);

        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "document.pdf";
        int nextVersion = existing.getDocumentVersion() + 1;
        String storedFilename = sanitizeEuFilename(originalName, element, existing.getCountryCode(), existing.getPidocType());
        if (storedFilename.length() > MAX_FILENAME_LENGTH) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "EU filename must not exceed 64 characters");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Could not read replacement file");
        }
        String md5 = computeMd5Hex(bytes);
        String mime = file.getContentType() != null ? file.getContentType() : "application/pdf";
        String seq = existing.getSequenceNumber() != null ? existing.getSequenceNumber() : "0000";

        List<String> folderHierarchy = buildEuFolderHierarchy(
                project.getProjectCode(), seq, element, existing.getCountryCode(), existing.getLanguageCode());

        DocumentStorageService.StoredFileResult stored;
        try {
            stored = storageService.upload(folderHierarchy, storedFilename, bytes, mime);
        } catch (IOException ex) {
            logUploadFailure(currentUser, element.getElementKey(), "Storage upload error: " + ex.getMessage());
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store replacement document");
        }

        existing.setCurrentVersion(false);
        documentRepository.save(existing);

        M1Document replacement = new M1Document();
        replacement.setProjectId(projectId);
        replacement.setModuleId("M1_EU");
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
        replacement.setCountryCode(existing.getCountryCode());
        replacement.setLanguageCode(existing.getLanguageCode());
        replacement.setPidocType(existing.getPidocType());
        replacement.setChecksum(md5);
        replacement.setChecksumType("md5");
        replacement.setSequenceNumber(seq);
        replacement.setLeafOperation("replace");
        replacement.setLeafTitle(existing.getLeafTitle());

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
                currentUser, projectId, "M1_EU", existing.getEctdElementId(), saved.getId(),
                "DOC_REPLACED",
                "Replaced EU document " + storedFilename + " (v" + nextVersion + ", MD5: " + md5 + ")",
                existing.getDocumentStatus().name(), M1DocumentStatus.UPDATED.name(), trimmedRemark, ActivityResult.SUCCESS
        );

        return EuM1DocumentDto.from(saved);
    }

    @GetMapping("/documents/{documentId}/download")
    public ResponseEntity<byte[]> downloadDocument(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId,
            @PathVariable String documentId,
            @RequestParam(defaultValue = "false") boolean inline) {

        verifyEuProjectAccess(currentUser, projectId);
        M1Document doc = documentRepository.findById(documentId)
                .filter(d -> projectId.equals(d.getProjectId()) && "M1_EU".equals(d.getModuleId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));

        try {
            byte[] bytes = storageService.download(doc.getGoogleDriveFileId(), doc.getGoogleDriveFolderId());
            activityLogService.record(
                    currentUser, null, null, null,
                    inline ? "DOC_VIEWED" : "DOC_DOWNLOADED", "DOCUMENTS",
                    (inline ? "Previewed " : "Downloaded ") + doc.getStoredFilename(),
                    doc.getId(), null, ActivityResult.SUCCESS
            );
            String disp = inline ? "inline" : "attachment";
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, disp + "; filename=\"" + doc.getStoredFilename() + "\"")
                    .contentType(MediaType.parseMediaType(doc.getMimeType()))
                    .body(bytes);
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Document binary not found in storage");
        }
    }

    @GetMapping("/documents/{documentId}/versions")
    public List<EuM1DocumentDto> getDocumentVersions(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId,
            @PathVariable String documentId) {

        verifyEuProjectAccess(currentUser, projectId);
        M1Document current = documentRepository.findById(documentId)
                .filter(d -> projectId.equals(d.getProjectId()) && "M1_EU".equals(d.getModuleId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));

        List<EuM1DocumentDto> chain = new ArrayList<>();
        M1Document cursor = current;
        while (cursor != null) {
            chain.add(EuM1DocumentDto.from(cursor));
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
            @NotBlank(message = "Reason for Change / Remarks is required") String remark
    ) {
    }

    @PatchMapping("/documents/{documentId}/status")
    public EuM1DocumentDto updateDocumentStatus(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId,
            @PathVariable String documentId,
            @Valid @RequestBody UpdateStatusRequest body) {

        String trimmedRemark = requireRemark(body.remark());
        verifyEuProjectAccess(currentUser, projectId);
        verifyUploadPermission(currentUser, projectId);

        M1Document doc = documentRepository.findById(documentId)
                .filter(d -> projectId.equals(d.getProjectId()) && "M1_EU".equals(d.getModuleId()))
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
                currentUser, projectId, "M1_EU", doc.getEctdElementId(), saved.getId(),
                "DOC_STATUS_CHANGED",
                "Updated EU document " + doc.getStoredFilename() + " status from " + prev + " to " + body.status().name(),
                prev, body.status().name(), trimmedRemark, ActivityResult.SUCCESS
        );

        return EuM1DocumentDto.from(saved);
    }

    @DeleteMapping("/documents/{documentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteDocument(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId,
            @PathVariable String documentId,
            @RequestParam("remark") String remark) {

        String trimmedRemark = requireRemark(remark);
        verifyEuProjectAccess(currentUser, projectId);
        verifyUploadPermission(currentUser, projectId);

        M1Document doc = documentRepository.findById(documentId)
                .filter(d -> projectId.equals(d.getProjectId()) && "M1_EU".equals(d.getModuleId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));

        try {
            storageService.delete(doc.getGoogleDriveFileId(), doc.getGoogleDriveFolderId());
        } catch (IOException ignored) {
        }

        documentRepository.delete(doc);
        activityLogService.recordDocumentAction(
                currentUser, projectId, "M1_EU", doc.getEctdElementId(), doc.getId(),
                "DOC_DELETED",
                "Deleted EU document " + doc.getStoredFilename() + " from " + doc.getEctdElementId(),
                doc.getDocumentStatus().name(), "DELETED", trimmedRemark, ActivityResult.SUCCESS
        );
    }

    private String requireRemark(String remark) {
        if (remark == null || remark.trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reason for Change / Remarks is required");
        }
        return remark.trim();
    }

    @GetMapping(value = "/backbone-xml", produces = MediaType.APPLICATION_XML_VALUE)
    public ResponseEntity<byte[]> generateBackboneXml(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String projectId) {

        Project project = verifyEuProjectAccess(currentUser, projectId);
        List<EuEnvelope> envelopes = envelopeRepository.findByProjectIdOrderByCountryAsc(projectId);
        List<EuM1Element> elements = elementRepository.findAllByOrderBySortOrderAsc();
        Map<String, List<M1Document>> docsByElement = documentRepository
                .findByProjectIdAndIsCurrentVersionTrueOrderByUploadedAtDesc(projectId)
                .stream()
                .filter(d -> "M1_EU".equals(d.getModuleId()))
                .collect(Collectors.groupingBy(M1Document::getEctdElementId));

        StringBuilder xml = new StringBuilder();
        xml.append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
        xml.append("<eu:eu-backbone dtd-version=\"3.1\" xmlns:eu=\"http://europa.eu.int\" xmlns:xlink=\"http://www.w3c.org/1999/xlink\">\n");
        xml.append("  <eu-envelope>\n");
        for (EuEnvelope env : envelopes) {
            xml.append("    <envelope country=\"").append(esc(env.getCountry())).append("\">\n");
            xml.append("      <identifier>").append(esc(env.getEnvelopeIdentifier())).append("</identifier>\n");
            xml.append("      <submission type=\"").append(esc(env.getSubmissionType())).append("\"");
            if (env.getSubmissionMode() != null) {
                xml.append(" mode=\"").append(esc(env.getSubmissionMode())).append("\"");
            }
            xml.append(">\n");
            if (env.getSubmissionNumber() != null) {
                xml.append("        <number>").append(esc(env.getSubmissionNumber())).append("</number>\n");
            }
            xml.append("        <procedure-tracking><number>").append(esc(env.getProcedureTrackingNumber())).append("</number></procedure-tracking>\n");
            xml.append("      </submission>\n");
            xml.append("      <submission-unit type=\"").append(esc(env.getSubmissionUnitType())).append("\"/>\n");
            xml.append("      <applicant>").append(esc(env.getApplicant())).append("</applicant>\n");
            xml.append("      <agency code=\"").append(esc(env.getAgencyCode())).append("\"/>\n");
            xml.append("      <procedure type=\"").append(esc(env.getProcedureType())).append("\"/>\n");
            xml.append("      <invented-name>").append(esc(env.getInventedName())).append("</invented-name>\n");
            if (env.getInn() != null) {
                xml.append("      <inn>").append(esc(env.getInn())).append("</inn>\n");
            }
            xml.append("      <sequence>").append(esc(env.getSequence())).append("</sequence>\n");
            xml.append("      <related-sequence>").append(esc(env.getRelatedSequence())).append("</related-sequence>\n");
            if (env.getSubmissionDescription() != null) {
                xml.append("      <submission-description>").append(esc(env.getSubmissionDescription())).append("</submission-description>\n");
            }
            xml.append("    </envelope>\n");
        }
        xml.append("  </eu-envelope>\n");
        xml.append("  <m1-eu>\n");
        for (EuM1Element el : elements) {
            if (el.getLeavesType() == M1LeavesType.NO) {
                continue;
            }
            List<M1Document> docs = docsByElement.getOrDefault(el.getElementKey(), List.of());
            if (docs.isEmpty()) {
                continue;
            }
            xml.append("    <").append(el.getXmlElementName()).append(">\n");
            for (M1Document d : docs) {
                String href = el.getFolderPath()
                        + (d.getCountryCode() != null && el.isCountryRequired() ? "/" + d.getCountryCode() : "")
                        + (d.getLanguageCode() != null && el.isLanguageRequired() ? "/" + d.getLanguageCode() : "")
                        + "/" + d.getStoredFilename();
                String op = d.getLeafOperation() != null ? d.getLeafOperation() : "new";
                String leafId = "leaf-" + d.getId().substring(0, 8);
                String leafAttrs = "ID=\"" + leafId + "\" operation=\"" + esc(op)
                        + "\" checksum=\"" + esc(d.getChecksum()) + "\" checksum-type=\"md5\" xlink:href=\"" + esc(href) + "\"";
                if (el.isPidocRequired()) {
                    xml.append("      <pi-doc xml:lang=\"").append(esc(d.getLanguageCode()))
                            .append("\" type=\"").append(esc(d.getPidocType()))
                            .append("\" country=\"").append(esc(d.getCountryCode())).append("\">\n");
                    xml.append("        <leaf ").append(leafAttrs).append(">\n");
                    xml.append("          <title>").append(esc(d.getLeafTitle() != null ? d.getLeafTitle() : d.getStoredFilename())).append("</title>\n");
                    xml.append("        </leaf>\n");
                    xml.append("      </pi-doc>\n");
                } else if (el.isCountryRequired()) {
                    xml.append("      <specific country=\"").append(esc(d.getCountryCode())).append("\">\n");
                    xml.append("        <leaf ").append(leafAttrs).append(">\n");
                    xml.append("          <title>").append(esc(d.getLeafTitle() != null ? d.getLeafTitle() : d.getStoredFilename())).append("</title>\n");
                    xml.append("        </leaf>\n");
                    xml.append("      </specific>\n");
                } else {
                    xml.append("      <leaf ").append(leafAttrs).append(">\n");
                    xml.append("        <title>").append(esc(d.getLeafTitle() != null ? d.getLeafTitle() : d.getStoredFilename())).append("</title>\n");
                    xml.append("      </leaf>\n");
                }
            }
            xml.append("    </").append(el.getXmlElementName()).append(">\n");
        }
        xml.append("  </m1-eu>\n");
        xml.append("</eu:eu-backbone>\n");

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"eu-regional.xml\"")
                .contentType(MediaType.APPLICATION_XML)
                .body(xml.toString().getBytes(StandardCharsets.UTF_8));
    }

    private Project verifyEuProjectAccess(UserAccount currentUser, String projectId) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));

        if (!"EU_EMA".equals(project.getRegionCode())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "EU Module 1 is only available for EU (EMA) projects");
        }

        boolean authorized = project.getCreatedByUserId().equals(currentUser.getId())
                || project.getDefaultAdminId().equals(currentUser.getId())
                || projectMemberRepository.existsByProjectIdAndUserId(projectId, currentUser.getId())
                || projectPermissionRepository.existsByProjectIdAndUserId(projectId, currentUser.getId());

        if (!authorized) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not authorized to access this project");
        }
        return project;
    }

    private void verifyUploadPermission(UserAccount currentUser, String projectId) {
        Project project = projectRepository.findById(projectId).orElseThrow();
        if (project.getCreatedByUserId().equals(currentUser.getId())) {
            return;
        }
        ProjectPermission perm = projectPermissionRepository.findByProjectIdAndUserId(projectId, currentUser.getId())
                .orElse(null);
        if (perm == null || (!perm.isCanManageDocs() && !perm.isCanEdit())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have document upload permission on this project");
        }
    }

    private void validateFile(UserAccount currentUser, EuM1Element element, MultipartFile file) {
        if (file.isEmpty()) {
            logUploadFailure(currentUser, element.getElementKey(), "Empty file rejected");
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Uploaded file cannot be empty");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            logUploadFailure(currentUser, element.getElementKey(), "File exceeded 50MB limit");
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File size exceeds 50 MB limit");
        }
        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "";
        if (originalName.contains("%") || originalName.contains("/") || originalName.contains("<") || originalName.contains(">")) {
            logUploadFailure(currentUser, element.getElementKey(), "Illegal characters in filename: " + originalName);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Filename contains illegal characters (%, /, <, >)");
        }
        String ext = extractExtension(originalName);
        Set<String> allowed = Arrays.stream(element.getAllowedFormats().split(","))
                .map(String::trim)
                .map(String::toUpperCase)
                .collect(Collectors.toSet());
        if (!allowed.contains(ext)) {
            logUploadFailure(currentUser, element.getElementKey(), "Unsupported file format: " + ext);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Unsupported file format ." + ext + ". Allowed: " + element.getAllowedFormats());
        }
    }

    private List<String> buildEuFolderHierarchy(
            String projectCode,
            String sequenceNumber,
            EuM1Element element,
            String cc,
            String ll) {
        List<String> path = new ArrayList<>();
        path.add("Projects");
        path.add(projectCode);
        path.add(sequenceNumber);
        path.add("m1");
        path.add("eu");
        for (String seg : element.getFolderPath().split("/")) {
            if (!seg.isBlank()) {
                path.add(seg.trim().toLowerCase(Locale.ROOT));
            }
        }
        if (element.isCountryRequired() && cc != null) {
            path.add(cc);
        }
        if (element.isLanguageRequired() && ll != null) {
            path.add(ll);
        }
        return path;
    }

    private String sanitizeEuFilename(String originalName, EuM1Element element, String cc, String pidoc) {
        String base = originalName.trim().toLowerCase(Locale.ROOT)
                .replaceAll("\\s+", "-")
                .replaceAll("[^a-z0-9._-]", "");
        if (base.isBlank()) {
            base = "document.pdf";
        }
        // Prefix with CC (or CC-PIDOC) if user uploaded a generic filename without it
        if (element.isPidocRequired() && cc != null && pidoc != null && !base.startsWith(cc + "-" + pidoc)) {
            return cc + "-" + pidoc + "-" + base;
        }
        if (element.isCountryRequired() && cc != null && !base.startsWith(cc + "-")) {
            return cc + "-" + base;
        }
        return base;
    }

    private String computeMd5Hex(byte[] bytes) {
        try {
            MessageDigest md = MessageDigest.getInstance("MD5");
            byte[] digest = md.digest(bytes);
            StringBuilder sb = new StringBuilder();
            for (byte b : digest) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("MD5 algorithm not available", e);
        }
    }

    private String normalizeCode(String val) {
        if (val == null || val.isBlank()) {
            return null;
        }
        return val.trim().toLowerCase(Locale.ROOT);
    }

    private String extractExtension(String filename) {
        int idx = filename.lastIndexOf('.');
        return idx >= 0 ? filename.substring(idx + 1).trim().toUpperCase(Locale.ROOT) : "";
    }

    private void logUploadFailure(UserAccount user, String elementKey, String detail) {
        activityLogService.record(
                user, null, null, null,
                "DOC_UPLOAD_FAILED", "DOCUMENTS",
                "EU " + elementKey + ": " + detail,
                null, null, ActivityResult.FAILURE
        );
    }

    private static String esc(String value) {
        if (value == null) return "";
        return value.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&apos;");
    }
}
