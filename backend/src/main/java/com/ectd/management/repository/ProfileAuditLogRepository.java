package com.ectd.management.repository;

import com.ectd.management.domain.ProfileAuditLog;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface ProfileAuditLogRepository extends MongoRepository<ProfileAuditLog, String> {
}
