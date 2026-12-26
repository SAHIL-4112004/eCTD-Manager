package com.ectd.management.repository;

import com.ectd.management.domain.StatusAuditLog;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface StatusAuditLogRepository extends MongoRepository<StatusAuditLog, String> {
    List<StatusAuditLog> findTop50ByOrderByCreatedAtDesc();
}
