package com.ectd.management.repository;

import com.ectd.management.domain.ProjectPermission;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface ProjectPermissionRepository extends MongoRepository<ProjectPermission, String> {
    List<ProjectPermission> findByUserId(String userId);
    Optional<ProjectPermission> findByProjectIdAndUserId(String projectId, String userId);
    boolean existsByProjectIdAndUserId(String projectId, String userId);
    void deleteByProjectId(String projectId);
}
