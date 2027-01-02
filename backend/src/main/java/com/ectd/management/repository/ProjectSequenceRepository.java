package com.ectd.management.repository;

import com.ectd.management.domain.ProjectSequence;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ProjectSequenceRepository extends MongoRepository<ProjectSequence, String> {
    List<ProjectSequence> findByProjectIdOrderByCreatedAtAsc(String projectId);
    boolean existsByProjectIdAndLifecycleKeyAndSequenceNumber(String projectId, String lifecycleKey, String sequenceNumber);
    void deleteByProjectId(String projectId);
}
