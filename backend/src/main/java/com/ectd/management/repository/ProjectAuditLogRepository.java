package com.ectd.management.repository;

import com.ectd.management.domain.ProjectAuditLog;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface ProjectAuditLogRepository extends MongoRepository<ProjectAuditLog, String> {
}
