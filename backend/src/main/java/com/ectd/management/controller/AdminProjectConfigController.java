package com.ectd.management.controller;

import com.ectd.management.domain.*;
import com.ectd.management.repository.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/admin/project-config")
public class AdminProjectConfigController {

    private final DepartmentRepository departmentRepository;
    private final ClientRepository clientRepository;
    private final ProjectTypeRepository projectTypeRepository;
    private final PublishTypeRepository publishTypeRepository;
    private final ProjectAuditLogRepository auditLogRepository;

    public AdminProjectConfigController(
            DepartmentRepository departmentRepository,
            ClientRepository clientRepository,
            ProjectTypeRepository projectTypeRepository,
            PublishTypeRepository publishTypeRepository,
            ProjectAuditLogRepository auditLogRepository) {
        this.departmentRepository = departmentRepository;
        this.clientRepository = clientRepository;
        this.projectTypeRepository = projectTypeRepository;
        this.publishTypeRepository = publishTypeRepository;
        this.auditLogRepository = auditLogRepository;
    }

    public record CodeNameRequest(
            @NotBlank(message = "Name is required") String name,
            @NotBlank(message = "Code is required") String code
    ) {
    }

    public record NameRequest(@NotBlank(message = "Name is required") String name) {
    }

    @GetMapping("/departments")
    public List<Department> listDepartments() {
        return departmentRepository.findByActiveTrueOrderByNameAsc();
    }

    @PostMapping("/departments")
    @ResponseStatus(HttpStatus.CREATED)
    public Department createDepartment(
            @AuthenticationPrincipal UserAccount admin,
            @Valid @RequestBody CodeNameRequest req) {
        if (departmentRepository.existsByNameIgnoreCaseOrCodeIgnoreCase(req.name().trim(), req.code().trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Department name or code already exists");
        }
        Department d = new Department();
        d.setName(req.name().trim());
        d.setCode(req.code().trim().toUpperCase());
        Department saved = departmentRepository.save(d);
        recordConfigAudit("CONFIG_DEPARTMENT_ADDED", "Added department " + saved.getName(), admin.getEmail());
        return saved;
    }

    @GetMapping("/clients")
    public List<Client> listClients() {
        return clientRepository.findByActiveTrueOrderByNameAsc();
    }

    @PostMapping("/clients")
    @ResponseStatus(HttpStatus.CREATED)
    public Client createClient(
            @AuthenticationPrincipal UserAccount admin,
            @Valid @RequestBody CodeNameRequest req) {
        if (clientRepository.existsByNameIgnoreCaseOrCodeIgnoreCase(req.name().trim(), req.code().trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Client name or code already exists");
        }
        Client c = new Client();
        c.setName(req.name().trim());
        c.setCode(req.code().trim().toUpperCase());
        Client saved = clientRepository.save(c);
        recordConfigAudit("CONFIG_CLIENT_ADDED", "Added client " + saved.getName(), admin.getEmail());
        return saved;
    }

    @GetMapping("/project-types")
    public List<ProjectType> listProjectTypes() {
        return projectTypeRepository.findByActiveTrueOrderByNameAsc();
    }

    @PostMapping("/project-types")
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectType createProjectType(
            @AuthenticationPrincipal UserAccount admin,
            @Valid @RequestBody NameRequest req) {
        if (projectTypeRepository.existsByNameIgnoreCase(req.name().trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Project type already exists");
        }
        ProjectType pt = new ProjectType();
        pt.setName(req.name().trim());
        ProjectType saved = projectTypeRepository.save(pt);
        recordConfigAudit("CONFIG_PROJECT_TYPE_ADDED", "Added project type " + saved.getName(), admin.getEmail());
        return saved;
    }

    @GetMapping("/publish-types")
    public List<PublishType> listPublishTypes() {
        return publishTypeRepository.findByActiveTrueOrderByNameAsc();
    }

    @PostMapping("/publish-types")
    @ResponseStatus(HttpStatus.CREATED)
    public PublishType createPublishType(
            @AuthenticationPrincipal UserAccount admin,
            @Valid @RequestBody NameRequest req) {
        if (publishTypeRepository.existsByNameIgnoreCase(req.name().trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Publish type already exists");
        }
        PublishType pt = new PublishType();
        pt.setName(req.name().trim());
        PublishType saved = publishTypeRepository.save(pt);
        recordConfigAudit("CONFIG_PUBLISH_TYPE_ADDED", "Added publish type " + saved.getName(), admin.getEmail());
        return saved;
    }

    private void recordConfigAudit(String action, String desc, String performedBy) {
        ProjectAuditLog log = new ProjectAuditLog();
        log.setActionType(action);
        log.setDescription(desc);
        log.setPerformedBy(performedBy);
        auditLogRepository.save(log);
    }
}
