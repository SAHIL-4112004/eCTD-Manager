package com.ectd.management.repository;

import com.ectd.management.domain.ProjectPermission;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProjectPermissionRepository extends JpaRepository<ProjectPermission, UUID> {
    List<ProjectPermission> findByUserId(UUID userId);
    Optional<ProjectPermission> findByProjectIdAndUserId(UUID projectId, UUID userId);
    boolean existsByProjectIdAndUserId(UUID projectId, UUID userId);
}
