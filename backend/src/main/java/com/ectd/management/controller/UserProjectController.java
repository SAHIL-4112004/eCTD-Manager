package com.ectd.management.controller;

import com.ectd.management.domain.*;
import com.ectd.management.repository.*;
import com.ectd.management.service.ActivityLogService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.Year;
import java.util.*;

@RestController
@RequestMapping("/api/user")
public class UserProjectController {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final RegulatoryRegionRepository regionRepository;
    private final RegionalImplementationPackageRepository packageRepository;
    private final ProjectTemplateRepository templateRepository;
    private final FdaMasterOptionRepository fdaOptionRepository;
    private final DepartmentRepository departmentRepository;
    private final ClientRepository clientRepository;
    private final ProjectTypeRepository projectTypeRepository;
    private final PublishTypeRepository publishTypeRepository;
    private final UserAccountRepository userRepository;
    private final ProjectRepository projectRepository;
    private final ProjectAdminRepository projectAdminRepository;
    private final ProjectPermissionRepository projectPermissionRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final ProjectAuditLogRepository projectAuditLogRepository;
    private final M1DocumentRepository m1DocumentRepository;
    private final M1FormSubmissionRepository m1FormSubmissionRepository;
    private final ProjectDeletionRequestRepository deletionRequestRepository;
    private final ActivityLogService activityLogService;

    public UserProjectController(
            RegulatoryRegionRepository regionRepository,
            RegionalImplementationPackageRepository packageRepository,
            ProjectTemplateRepository templateRepository,
            FdaMasterOptionRepository fdaOptionRepository,
            DepartmentRepository departmentRepository,
            ClientRepository clientRepository,
            ProjectTypeRepository projectTypeRepository,
            PublishTypeRepository publishTypeRepository,
            UserAccountRepository userRepository,
            ProjectRepository projectRepository,
            ProjectAdminRepository projectAdminRepository,
            ProjectPermissionRepository projectPermissionRepository,
            ProjectMemberRepository projectMemberRepository,
            ProjectAuditLogRepository projectAuditLogRepository,
            M1DocumentRepository m1DocumentRepository,
            M1FormSubmissionRepository m1FormSubmissionRepository,
            ProjectDeletionRequestRepository deletionRequestRepository,
            ActivityLogService activityLogService) {
        this.regionRepository = regionRepository;
        this.packageRepository = packageRepository;
        this.templateRepository = templateRepository;
        this.fdaOptionRepository = fdaOptionRepository;
        this.departmentRepository = departmentRepository;
        this.clientRepository = clientRepository;
        this.projectTypeRepository = projectTypeRepository;
        this.publishTypeRepository = publishTypeRepository;
        this.userRepository = userRepository;
        this.projectRepository = projectRepository;
        this.projectAdminRepository = projectAdminRepository;
        this.projectPermissionRepository = projectPermissionRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.projectAuditLogRepository = projectAuditLogRepository;
        this.m1DocumentRepository = m1DocumentRepository;
        this.m1FormSubmissionRepository = m1FormSubmissionRepository;
        this.deletionRequestRepository = deletionRequestRepository;
        this.activityLogService = activityLogService;
    }

    public record OptionDto(String id, String name, String extra) {
    }

    public record RegionalPackageDto(
            String id,
            String ectdVersionId,
            String ectdVersionNumber,
            String packageName,
            String packageVersion,
            String m1GuideReference,
            String controlledVocabularyReference,
            String validationSpecReference,
            String oidReference,
            boolean supportsV322Transition
    ) {
        public static RegionalPackageDto from(RegionalImplementationPackage p) {
            return new RegionalPackageDto(
                    p.getId(),
                    p.getEctdVersionId(),
                    p.getEctdVersionNumber(),
                    p.getPackageName(),
                    p.getPackageVersion(),
                    p.getM1GuideReference(),
                    p.getControlledVocabularyReference(),
                    p.getValidationSpecReference(),
                    p.getOidReference(),
                    p.isSupportsV322Transition()
            );
        }
    }

    public record ProjectConfigOptionsResponse(
            List<RegulatoryRegion> regions,
            List<OptionDto> templates,
            List<OptionDto> publishTypes,
            List<OptionDto> departments,
            List<OptionDto> clients,
            List<OptionDto> projectTypes,
            List<OptionDto> fdaCenters,
            List<OptionDto> fdaApplications,
            List<OptionDto> fdaSubmissions,
            List<OptionDto> admins
    ) {
    }

    public record CreateProjectRequest(
            @NotBlank(message = "Project Name is required") String projectName,
            @NotBlank(message = "Template Name is required") String templateId,
            @NotBlank(message = "Publish Type is required") String publishTypeId,
            @NotBlank(message = "Region is required") String regionId,
            @NotBlank(message = "Department is required") String departmentId,
            @NotBlank(message = "Client is required") String clientId,
            @NotBlank(message = "Project Type is required") String projectTypeId,
            String applicationCenter,
            String applicationType,
            String submissionType,
            String remarks,
            @NotBlank(message = "Default Admin is required") String defaultAdminId,
            @NotNull(message = "Copy User Rights selection is required") Boolean copyUserRights
    ) {
    }

    public record ProjectSummaryDto(
            String id,
            String projectCode,
            String projectName,
            String templateName,
            String regionCode,
            String regionName,
            String ectdVersion,
            String regionalPackageVersion,
            String regionalPackageName,
            String publishType,
            String department,
            String client,
            String projectType,
            String applicationCenter,
            String applicationType,
            String submissionType,
            String createdByName,
            String defaultAdminName,
            String status,
            boolean isDemo,
            boolean copyUserRights,
            String remarks,
            Instant createdAt
    ) {
        public static ProjectSummaryDto from(Project p) {
            return new ProjectSummaryDto(
                    p.getId(),
                    p.getProjectCode(),
                    p.getProjectName(),
                    p.getTemplateName(),
                    p.getRegionCode(),
                    p.getRegionName(),
                    p.getEctdVersionSnapshot(),
                    p.getRegionalPackageVersionSnapshot(),
                    p.getRegionalPackageName(),
                    p.getPublishTypeName(),
                    p.getDepartmentName(),
                    p.getClientName(),
                    p.getProjectTypeName(),
                    p.getApplicationCenter(),
                    p.getApplicationType(),
                    p.getSubmissionType(),
                    p.getCreatedByName(),
                    p.getDefaultAdminName(),
                    p.getStatus(),
                    p.isDemo(),
                    p.isCopyUserRights(),
                    p.getRemarks(),
                    p.getCreatedAt()
            );
        }
    }

    @GetMapping("/project-config/options")
    public ProjectConfigOptionsResponse getConfigOptions() {
        List<String> regionOrder = List.of("US_FDA", "EU_EMA", "JP_PMDA");
        List<RegulatoryRegion> regions = regionRepository.findByActiveTrueOrderByNameAsc().stream()
                .sorted(Comparator.comparingInt(r -> {
                    int idx = regionOrder.indexOf(r.getCode());
                    return idx >= 0 ? idx : 99;
                }))
                .toList();

        List<OptionDto> templates = templateRepository.findByActiveTrueOrderBySortOrderAsc().stream()
                .map(t -> new OptionDto(t.getId(), t.getName(), t.getEctdVersionNumber())).toList();
        List<OptionDto> publishTypes = publishTypeRepository.findByActiveTrueOrderByNameAsc().stream()
                .map(p -> new OptionDto(p.getId(), p.getName(), null)).toList();
        List<OptionDto> departments = departmentRepository.findByActiveTrueOrderByNameAsc().stream()
                .map(d -> new OptionDto(d.getId(), d.getName(), d.getCode())).toList();
        List<OptionDto> clients = clientRepository.findByActiveTrueOrderByNameAsc().stream()
                .map(c -> new OptionDto(c.getId(), c.getName(), c.getCode())).toList();
        List<OptionDto> projectTypes = projectTypeRepository.findByActiveTrueOrderByNameAsc().stream()
                .map(p -> new OptionDto(p.getId(), p.getName(), null)).toList();

        List<OptionDto> fdaCenters = fdaOptionRepository.findByCategoryAndActiveTrueOrderBySortOrderAsc("CENTER").stream()
                .map(o -> new OptionDto(o.getId(), o.getName(), null)).toList();
        List<OptionDto> fdaApplications = fdaOptionRepository.findByCategoryAndActiveTrueOrderBySortOrderAsc("APPLICATION").stream()
                .map(o -> new OptionDto(o.getId(), o.getName(), null)).toList();
        List<OptionDto> fdaSubmissions = fdaOptionRepository.findByCategoryAndActiveTrueOrderBySortOrderAsc("SUBMISSION").stream()
                .map(o -> new OptionDto(o.getId(), o.getName(), null)).toList();

        List<OptionDto> admins = userRepository.findByRoleNameOrderByFullNameAsc("ADMIN").stream()
                .filter(a -> a.getStatus() == AccountStatus.ACTIVE)
                .map(a -> new OptionDto(a.getId(), a.getFullName(), a.getEmail())).toList();

        return new ProjectConfigOptionsResponse(
                regions, templates, publishTypes, departments, clients, projectTypes,
                fdaCenters, fdaApplications, fdaSubmissions, admins
        );
    }

    @GetMapping("/project-config/regions/{regionId}/packages")
    public List<RegionalPackageDto> getRegionPackages(@PathVariable String regionId) {
        return packageRepository.findByRegionIdAndActiveTrueOrderByCreatedAtDesc(regionId)
                .stream()
                .map(RegionalPackageDto::from)
                .toList();
    }

    @PostMapping("/projects")
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectSummaryDto createProject(
            @AuthenticationPrincipal UserAccount currentUser,
            @Valid @RequestBody CreateProjectRequest req) {

        String trimmedName = req.projectName().trim();
        if (projectRepository.existsByClientIdAndProjectNameIgnoreCase(req.clientId(), trimmedName)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Project name already exists for this client");
        }

        ProjectTemplate template = templateRepository.findById(req.templateId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid template selected"));

        RegulatoryRegion region = regionRepository.findById(req.regionId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid regulatory region"));

        List<RegionalImplementationPackage> regionPackages = packageRepository
                .findByRegionIdAndActiveTrueOrderByCreatedAtDesc(region.getId());
        if (regionPackages.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No implementation package configured for selected region");
        }

        RegionalImplementationPackage pkg = regionPackages.stream()
                .filter(p -> p.getEctdVersionNumber().equals(template.getEctdVersionNumber()))
                .findFirst()
                .orElse(regionPackages.get(0));

        boolean isUsFda = "US_FDA".equals(region.getCode());
        String center = req.applicationCenter() != null ? req.applicationCenter().trim() : null;
        String appType = req.applicationType() != null ? req.applicationType().trim() : null;
        String subType = req.submissionType() != null ? req.submissionType().trim() : null;

        if (isUsFda) {
            if (center == null || center.isBlank() || appType == null || appType.isBlank() || subType == null || subType.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Center, Application, and Submission are required for US (FDA) projects");
            }
        } else {
            center = null;
            appType = null;
            subType = null;
        }

        PublishType publishType = publishTypeRepository.findById(req.publishTypeId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid publish type"));
        Department department = departmentRepository.findById(req.departmentId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid department"));
        Client client = clientRepository.findById(req.clientId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid client"));
        ProjectType projectType = projectTypeRepository.findById(req.projectTypeId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid project type"));

        UserAccount defaultAdmin = userRepository.findById(req.defaultAdminId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Default Admin"));
        if (!"ADMIN".equals(defaultAdmin.getRoleName()) || defaultAdmin.getStatus() != AccountStatus.ACTIVE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selected Default Admin must be an active administrator");
        }

        Project project = new Project();
        project.setProjectCode(generateUniqueProjectCode());
        project.setProjectName(trimmedName);
        project.setTemplateName(template.getName());
        project.setRegionId(region.getId());
        project.setRegionCode(region.getCode());
        project.setRegionName(region.getName());
        project.setEctdVersionId(pkg.getEctdVersionId());
        project.setRegionalPackageId(pkg.getId());
        project.setRegionalPackageName(pkg.getPackageName());
        project.setEctdVersionSnapshot(template.getEctdVersionNumber());
        project.setRegionalPackageVersionSnapshot(pkg.getPackageVersion());
        project.setPublishTypeId(publishType.getId());
        project.setPublishTypeName(publishType.getName());
        project.setDepartmentId(department.getId());
        project.setDepartmentName(department.getName());
        project.setClientId(client.getId());
        project.setClientName(client.getName());
        project.setProjectTypeId(projectType.getId());
        project.setProjectTypeName(projectType.getName());
        project.setApplicationCenter(center);
        project.setApplicationType(appType);
        project.setSubmissionType(subType);
        project.setRemarks(req.remarks() != null ? req.remarks().trim() : null);
        project.setDefaultAdminId(defaultAdmin.getId());
        project.setDefaultAdminName(defaultAdmin.getFullName());
        project.setCopyUserRights(req.copyUserRights());
        project.setStatus("ACTIVE");
        project.setCreatedByUserId(currentUser.getId());
        project.setCreatedByName(currentUser.getFullName());

        Project saved = projectRepository.save(project);

        ProjectAdmin pa = new ProjectAdmin();
        pa.setProjectId(saved.getId());
        pa.setAdminUserId(defaultAdmin.getId());
        projectAdminRepository.save(pa);

        ProjectMember creatorMember = new ProjectMember();
        creatorMember.setProjectId(saved.getId());
        creatorMember.setUserId(currentUser.getId());
        creatorMember.setMemberRole("CREATOR");
        projectMemberRepository.save(creatorMember);

        ProjectPermission creatorPerm = new ProjectPermission();
        creatorPerm.setProjectId(saved.getId());
        creatorPerm.setUserId(currentUser.getId());
        creatorPerm.setCanView(true);
        creatorPerm.setCanEdit(true);
        creatorPerm.setCanManageDocs(req.copyUserRights());
        creatorPerm.setCanValidate(req.copyUserRights());
        creatorPerm.setGrantedBy(req.copyUserRights() ? defaultAdmin.getEmail() : "STANDARD");
        projectPermissionRepository.save(creatorPerm);

        ProjectAuditLog audit = new ProjectAuditLog();
        audit.setProjectId(saved.getId());
        audit.setActionType("PROJECT_CREATED");
        audit.setDescription("Created project " + saved.getProjectCode() + " (" + region.getCode() + " / " + pkg.getPackageVersion() + ")");
        audit.setPerformedBy(currentUser.getEmail());
        projectAuditLogRepository.save(audit);

        activityLogService.recordUserAction(currentUser, "PROJECT_CREATED", "ECTD",
                "Created eCTD project " + saved.getProjectName() + " (" + saved.getProjectCode() + ")",
                ActivityResult.SUCCESS);

        return ProjectSummaryDto.from(saved);
    }

    @GetMapping("/projects/my")
    public List<ProjectSummaryDto> listMyProjects(@AuthenticationPrincipal UserAccount currentUser) {
        return projectRepository.findByCreatedByUserIdOrderByCreatedAtDesc(currentUser.getId())
                .stream()
                .map(ProjectSummaryDto::from)
                .toList();
    }

    @GetMapping("/projects/shared")
    public List<ProjectSummaryDto> listSharedProjects(@AuthenticationPrincipal UserAccount currentUser) {
        Set<String> sharedIds = new LinkedHashSet<>();
        for (ProjectMember m : projectMemberRepository.findByUserId(currentUser.getId())) {
            sharedIds.add(m.getProjectId());
        }
        for (ProjectPermission p : projectPermissionRepository.findByUserId(currentUser.getId())) {
            if (p.isCanView()) {
                sharedIds.add(p.getProjectId());
            }
        }
        List<Project> list = new ArrayList<>();
        projectRepository.findAllById(sharedIds).forEach(p -> {
            if (!p.getCreatedByUserId().equals(currentUser.getId())) {
                list.add(p);
            }
        });
        return list.stream()
                .sorted(Comparator.comparing(Project::getCreatedAt).reversed())
                .map(ProjectSummaryDto::from)
                .toList();
    }

    @GetMapping("/projects/{id}")
    public ProjectSummaryDto getProject(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String id) {
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));

        boolean authorized = project.getCreatedByUserId().equals(currentUser.getId())
                || project.getDefaultAdminId().equals(currentUser.getId())
                || projectMemberRepository.existsByProjectIdAndUserId(id, currentUser.getId())
                || projectPermissionRepository.existsByProjectIdAndUserId(id, currentUser.getId());

        if (!authorized) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not authorized to view this project");
        }
        return ProjectSummaryDto.from(project);
    }

    @PostMapping("/projects/demo")
    public ProjectSummaryDto createOrGetDemoProject(@AuthenticationPrincipal UserAccount currentUser) {
        Optional<Project> existing = projectRepository.findByCreatedByUserIdOrderByCreatedAtDesc(currentUser.getId())
                .stream()
                .filter(p -> p.isDemo() && "DEMO_US_eCTD_Project".equals(p.getProjectName()))
                .findFirst();
        if (existing.isPresent()) {
            return ProjectSummaryDto.from(existing.get());
        }

        RegulatoryRegion us = regionRepository.findByCode("US_FDA")
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "US_FDA region not configured"));

        RegionalImplementationPackage pkg = packageRepository.findByRegionIdAndActiveTrueOrderByCreatedAtDesc(us.getId())
                .stream()
                .filter(p -> "4.0".equals(p.getEctdVersionNumber()))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "USA eCTD v4.0 package not configured"));

        UserAccount defaultAdmin = userRepository.findByRoleNameOrderByFullNameAsc("ADMIN").stream()
                .filter(a -> a.getStatus() == AccountStatus.ACTIVE)
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "No active administrator available"));

        Department demoDept = departmentRepository.findAll().stream()
                .filter(d -> "DEMO_DEPT".equals(d.getCode()))
                .findFirst()
                .orElseGet(() -> {
                    Department d = new Department();
                    d.setCode("DEMO_DEPT");
                    d.setName("Demo Regulatory Affairs");
                    d.setActive(false);
                    return departmentRepository.save(d);
                });

        Client demoClient = clientRepository.findAll().stream()
                .filter(c -> "DEMO_CLIENT".equals(c.getCode()))
                .findFirst()
                .orElseGet(() -> {
                    Client c = new Client();
                    c.setCode("DEMO_CLIENT");
                    c.setName("Demo Pharma Sponsor");
                    c.setActive(false);
                    return clientRepository.save(c);
                });

        ProjectType demoProjectType = projectTypeRepository.findAll().stream()
                .filter(pt -> "eCTD".equalsIgnoreCase(pt.getName()))
                .findFirst()
                .orElseGet(() -> {
                    ProjectType pt = new ProjectType();
                    pt.setName("eCTD");
                    pt.setActive(false);
                    return projectTypeRepository.save(pt);
                });

        PublishType demoPublishType = publishTypeRepository.findAll().stream()
                .filter(pt -> "eCTD v4.0".equalsIgnoreCase(pt.getName()))
                .findFirst()
                .orElseGet(() -> {
                    PublishType pt = new PublishType();
                    pt.setName("eCTD v4.0");
                    pt.setActive(false);
                    return publishTypeRepository.save(pt);
                });

        Project project = new Project();
        project.setProjectCode(generateUniqueProjectCode());
        project.setProjectName("DEMO_US_eCTD_Project");
        project.setRegionId(us.getId());
        project.setRegionCode(us.getCode());
        project.setRegionName(us.getName());
        project.setEctdVersionId(pkg.getEctdVersionId());
        project.setRegionalPackageId(pkg.getId());
        project.setRegionalPackageName(pkg.getPackageName());
        project.setEctdVersionSnapshot("4.0");
        project.setRegionalPackageVersionSnapshot(pkg.getPackageVersion());
        project.setPublishTypeId(demoPublishType.getId());
        project.setPublishTypeName(demoPublishType.getName());
        project.setDepartmentId(demoDept.getId());
        project.setDepartmentName(demoDept.getName());
        project.setClientId(demoClient.getId());
        project.setClientName(demoClient.getName());
        project.setProjectTypeId(demoProjectType.getId());
        project.setProjectTypeName(demoProjectType.getName());
        project.setRemarks("Dedicated Demo eCTD Project for USA (FDA) Module 1 exploration and testing.");
        project.setDefaultAdminId(defaultAdmin.getId());
        project.setDefaultAdminName(defaultAdmin.getFullName());
        project.setCopyUserRights(false);
        project.setStatus("DEMO");
        project.setDemo(true);
        project.setCreatedByUserId(currentUser.getId());
        project.setCreatedByName(currentUser.getFullName());

        Project saved = projectRepository.save(project);

        ProjectMember creatorMember = new ProjectMember();
        creatorMember.setProjectId(saved.getId());
        creatorMember.setUserId(currentUser.getId());
        creatorMember.setMemberRole("CREATOR");
        projectMemberRepository.save(creatorMember);

        ProjectPermission perm = new ProjectPermission();
        perm.setProjectId(saved.getId());
        perm.setUserId(currentUser.getId());
        perm.setCanView(true);
        perm.setCanEdit(true);
        perm.setCanManageDocs(true);
        perm.setCanValidate(true);
        perm.setGrantedBy("DEMO_ENV");
        projectPermissionRepository.save(perm);

        activityLogService.recordUserAction(currentUser, "DEMO_PROJECT_CREATED", "ECTD",
                "Created Demo Project " + saved.getProjectName() + " (" + saved.getProjectCode() + ")",
                ActivityResult.SUCCESS);

        return ProjectSummaryDto.from(saved);
    }

    @PostMapping("/projects/{id}/reset-demo")
    public Map<String, String> resetDemoProject(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String id) {
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));

        if (!project.isDemo()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only demo projects can be reset");
        }
        if (!project.getCreatedByUserId().equals(currentUser.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only reset your own demo project");
        }

        List<M1Document> docs = m1DocumentRepository.findByProjectId(id);
        m1DocumentRepository.deleteAll(docs);
        List<M1FormSubmission> forms = m1FormSubmissionRepository.findByProjectIdOrderByUpdatedAtDesc(id);
        m1FormSubmissionRepository.deleteAll(forms);

        activityLogService.recordUserAction(currentUser, "DEMO_PROJECT_RESET", "ECTD",
                "Reset Demo Project " + project.getProjectCode() + " to empty state",
                ActivityResult.SUCCESS);

        return Map.of("message", "Demo project reset successfully. All Module 1 slots are now empty.");
    }

    public record DeleteProjectRequestInput(String reason) {
    }

    @PostMapping("/projects/{id}/delete-request")
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectDeletionRequest requestProjectDeletion(
            @AuthenticationPrincipal UserAccount currentUser,
            @PathVariable String id,
            @RequestBody(required = false) DeleteProjectRequestInput body) {

        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));

        if (!project.getCreatedByUserId().equals(currentUser.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the project creator can request deletion");
        }

        if (deletionRequestRepository.existsByProjectIdAndStatus(id, "PENDING")) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A deletion request for this project is already pending admin approval");
        }

        ProjectDeletionRequest req = new ProjectDeletionRequest();
        req.setProjectId(project.getId());
        req.setProjectCode(project.getProjectCode());
        req.setProjectName(project.getProjectName());
        req.setRegionName(project.getRegionName());
        req.setDepartmentName(project.getDepartmentName());
        req.setClientName(project.getClientName());
        req.setRequestedByUserId(currentUser.getId());
        req.setRequestedByName(currentUser.getFullName());
        req.setRequestedByEmail(currentUser.getEmail());
        req.setReason(body != null && body.reason() != null && !body.reason().isBlank() ? body.reason().trim() : null);
        req.setStatus("PENDING");
        req.setRequestedAt(Instant.now());

        ProjectDeletionRequest saved = deletionRequestRepository.save(req);

        ProjectAuditLog audit = new ProjectAuditLog();
        audit.setProjectId(project.getId());
        audit.setActionType("PROJECT_DELETE_REQUESTED");
        audit.setDescription("User requested project deletion (pending admin approval)");
        audit.setPerformedBy(currentUser.getEmail());
        projectAuditLogRepository.save(audit);

        activityLogService.recordUserAction(currentUser, "PROJECT_DELETE_REQUESTED", "ECTD",
                "Requested deletion of project " + project.getProjectName() + " (" + project.getProjectCode() + ")",
                ActivityResult.SUCCESS);

        return saved;
    }

    @GetMapping("/projects/delete-requests/my")
    public List<ProjectDeletionRequest> listMyDeletionRequests(@AuthenticationPrincipal UserAccount currentUser) {
        return deletionRequestRepository.findByRequestedByUserIdOrderByRequestedAtDesc(currentUser.getId());
    }

    private String generateUniqueProjectCode() {
        int year = Year.now().getValue();
        for (int i = 0; i < 10; i++) {
            int num = 1000 + RANDOM.nextInt(9000);
            String code = "PRJ-" + year + "-" + num;
            if (!projectRepository.existsByProjectCode(code)) {
                return code;
            }
        }
        return "PRJ-" + year + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
    }
}
