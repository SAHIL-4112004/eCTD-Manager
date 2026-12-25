package com.ectd.management.repository;

import com.ectd.management.domain.ProfileAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ProfileAuditLogRepository extends JpaRepository<ProfileAuditLog, UUID> {
}
