package com.ectd.management.repository;

import com.ectd.management.domain.Project;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ProjectRepository extends JpaRepository<Project, UUID> {
    boolean existsByClientIdAndProjectNameIgnoreCase(UUID clientId, String projectName);
    boolean existsByProjectCode(String projectCode);
    List<Project> findByCreatedByIdOrderByCreatedAtDesc(UUID createdById);
}
