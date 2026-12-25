package com.ectd.management.repository;

import com.ectd.management.domain.StatusAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface StatusAuditLogRepository extends JpaRepository<StatusAuditLog, UUID> {
    List<StatusAuditLog> findTop50ByOrderByCreatedAtDesc();
}
