package com.ectd.management.repository;

import com.ectd.management.domain.M1FormSubmission;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface M1FormSubmissionRepository extends JpaRepository<M1FormSubmission, UUID> {
    List<M1FormSubmission> findByProjectIdOrderByUpdatedAtDesc(UUID projectId);
}
