package com.ectd.management.repository;

import com.ectd.management.domain.M1DocumentVersion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface M1DocumentVersionRepository extends JpaRepository<M1DocumentVersion, UUID> {
    List<M1DocumentVersion> findByProjectIdAndEctdElementIdOrderByVersionNumberDesc(UUID projectId, String ectdElementId);
}
