package com.ectd.management.controller;

import com.ectd.management.domain.AccountStatus;
import com.ectd.management.domain.StatusAuditLog;
import com.ectd.management.domain.StudentBatch;
import com.ectd.management.domain.UserAccount;
import com.ectd.management.dto.BatchDtos;
import com.ectd.management.dto.UserDtos;
import com.ectd.management.repository.StatusAuditLogRepository;
import com.ectd.management.repository.StudentBatchRepository;
import com.ectd.management.repository.UserAccountRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/admin/batches")
public class AdminBatchController {

    private final StudentBatchRepository batchRepository;
    private final UserAccountRepository userRepository;
    private final StatusAuditLogRepository auditLogRepository;

    public AdminBatchController(
            StudentBatchRepository batchRepository,
            UserAccountRepository userRepository,
            StatusAuditLogRepository auditLogRepository) {
        this.batchRepository = batchRepository;
        this.userRepository = userRepository;
        this.auditLogRepository = auditLogRepository;
    }

    @GetMapping
    public List<BatchDtos.BatchSummaryResponse> listBatches() {
        return batchRepository.findAllByOrderByPassoutYearDesc()
                .stream()
                .map(batch -> {
                    List<UserAccount> students = userRepository.findByBatchIdAndRoleName(batch.getId(), "USER");
                    long active = students.stream().filter(s -> s.getStatus() == AccountStatus.ACTIVE).count();
                    long inactive = students.stream().filter(s -> s.getStatus() == AccountStatus.INACTIVE).count();
                    long suspended = students.stream().filter(s -> s.getStatus() == AccountStatus.SUSPENDED).count();
                    return new BatchDtos.BatchSummaryResponse(
                            batch.getId(),
                            batch.getPassoutYear(),
                            students.size(),
                            active,
                            inactive,
                            suspended,
                            batch.getCreatedAt()
                    );
                })
                .toList();
    }

    @GetMapping("/{passoutYear}/students")
    public List<UserDtos.UserResponse> listBatchStudents(
            @PathVariable int passoutYear,
            @RequestParam(required = false) String search) {
        StudentBatch batch = batchRepository.findByPassoutYear(passoutYear)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Batch not found"));

        String q = search != null ? search.trim().toLowerCase() : "";
        return userRepository.findByBatchIdAndRoleName(batch.getId(), "USER")
                .stream()
                .filter(s -> q.isEmpty()
                        || s.getFullName().toLowerCase().contains(q)
                        || s.getEnrollmentNumber().toLowerCase().contains(q)
                        || s.getEmail().toLowerCase().contains(q)
                        || s.getDepartment().toLowerCase().contains(q))
                .map(UserDtos.UserResponse::from)
                .toList();
    }

    @PostMapping("/{passoutYear}/status")
    @Transactional
    public BatchDtos.BulkStatusResponse bulkUpdateStatus(
            @PathVariable int passoutYear,
            @AuthenticationPrincipal UserAccount admin,
            @Valid @RequestBody BatchDtos.BulkStatusRequest request) {

        StudentBatch batch = batchRepository.findByPassoutYear(passoutYear)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Batch not found"));

        String reason = request.reason() != null ? request.reason().trim() : null;
        if (request.status() == AccountStatus.SUSPENDED && (reason == null || reason.isBlank())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A reason is required when suspending a batch");
        }

        List<UserAccount> students = userRepository.findByBatchIdAndRoleName(batch.getId(), "USER");
        Instant now = Instant.now();

        for (UserAccount student : students) {
            AccountStatus prev = student.getStatus();
            student.setStatus(request.status());
            student.setStatusReason(request.status() == AccountStatus.SUSPENDED ? reason : null);
            student.setStatusUpdatedAt(now);
            student.setStatusUpdatedBy(admin.getEmail());
            student.setUpdatedBy(admin.getEmail());

            StatusAuditLog indLog = new StatusAuditLog();
            indLog.setActionType("INDIVIDUAL");
            indLog.setPerformedBy(admin.getEmail());
            indLog.setTargetUserId(student.getId());
            indLog.setTargetUserEmail(student.getEmail());
            indLog.setPassoutYear(passoutYear);
            indLog.setPreviousStatus(prev);
            indLog.setNewStatus(request.status());
            indLog.setReason(reason);
            indLog.setAffectedCount(1);
            auditLogRepository.save(indLog);
        }
        userRepository.saveAll(students);

        StatusAuditLog bulkLog = new StatusAuditLog();
        bulkLog.setActionType("BULK");
        bulkLog.setPerformedBy(admin.getEmail());
        bulkLog.setPassoutYear(passoutYear);
        bulkLog.setNewStatus(request.status());
        bulkLog.setReason(reason);
        bulkLog.setAffectedCount(students.size());
        auditLogRepository.save(bulkLog);

        return new BatchDtos.BulkStatusResponse(
                passoutYear,
                request.status(),
                students.size(),
                "Updated " + students.size() + " students in Batch " + passoutYear + " to " + request.status()
        );
    }
}
