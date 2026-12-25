package com.ectd.management.repository;

import com.ectd.management.domain.M1Document;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface M1DocumentRepository extends JpaRepository<M1Document, UUID> {
    List<M1Document> findByProjectId(UUID projectId);
    List<M1Document> findByProjectIdAndIsCurrentVersionTrueOrderByUploadedAtDesc(UUID projectId);
}
