package com.ectd.management.repository;

import com.ectd.management.domain.M1Document;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface M1DocumentRepository extends MongoRepository<M1Document, String> {
    List<M1Document> findByProjectId(String projectId);
    List<M1Document> findByProjectIdAndIsCurrentVersionTrueOrderByUploadedAtDesc(String projectId);
}
