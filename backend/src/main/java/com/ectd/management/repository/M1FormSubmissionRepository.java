package com.ectd.management.repository;

import com.ectd.management.domain.M1FormSubmission;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface M1FormSubmissionRepository extends MongoRepository<M1FormSubmission, String> {
    List<M1FormSubmission> findByProjectIdOrderByUpdatedAtDesc(String projectId);
}
