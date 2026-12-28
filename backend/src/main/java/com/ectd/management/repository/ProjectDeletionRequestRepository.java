package com.ectd.management.repository;

import com.ectd.management.domain.ProjectDeletionRequest;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ProjectDeletionRequestRepository extends MongoRepository<ProjectDeletionRequest, String> {
    List<ProjectDeletionRequest> findAllByOrderByRequestedAtDesc();
    List<ProjectDeletionRequest> findByStatusOrderByRequestedAtDesc(String status);
    List<ProjectDeletionRequest> findByRequestedByUserIdOrderByRequestedAtDesc(String requestedByUserId);
    boolean existsByProjectIdAndStatus(String projectId, String status);
}
