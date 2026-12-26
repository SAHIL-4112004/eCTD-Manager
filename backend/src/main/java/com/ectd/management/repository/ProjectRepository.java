package com.ectd.management.repository;

import com.ectd.management.domain.Project;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ProjectRepository extends MongoRepository<Project, String> {
    boolean existsByClientIdAndProjectNameIgnoreCase(String clientId, String projectName);
    boolean existsByProjectCode(String projectCode);
    List<Project> findByCreatedByUserIdOrderByCreatedAtDesc(String createdByUserId);
}
