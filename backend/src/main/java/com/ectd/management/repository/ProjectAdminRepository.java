package com.ectd.management.repository;

import com.ectd.management.domain.ProjectAdmin;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface ProjectAdminRepository extends MongoRepository<ProjectAdmin, String> {
    void deleteByProjectId(String projectId);
}
