package com.ectd.management.repository;

import com.ectd.management.domain.EctdVersion;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface EctdVersionRepository extends MongoRepository<EctdVersion, String> {
    Optional<EctdVersion> findByVersionNumber(String versionNumber);
    List<EctdVersion> findByActiveTrueOrderByVersionNumberDesc();
}
