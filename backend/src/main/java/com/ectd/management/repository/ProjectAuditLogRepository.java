package com.ectd.management.repository;

import com.ectd.management.domain.ProjectAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ProjectAuditLogRepository extends JpaRepository<ProjectAuditLog, UUID> {
}
