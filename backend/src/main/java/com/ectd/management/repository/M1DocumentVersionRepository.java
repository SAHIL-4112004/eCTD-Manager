package com.ectd.management.repository;

import com.ectd.management.domain.M1DocumentVersion;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface M1DocumentVersionRepository extends MongoRepository<M1DocumentVersion, String> {
    List<M1DocumentVersion> findByProjectIdAndEctdElementIdOrderByVersionNumberDesc(String projectId, String ectdElementId);
    void deleteByProjectId(String projectId);
}
