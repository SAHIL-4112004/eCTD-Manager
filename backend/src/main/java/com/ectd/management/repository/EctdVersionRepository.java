package com.ectd.management.repository;

import com.ectd.management.domain.EctdVersion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EctdVersionRepository extends JpaRepository<EctdVersion, UUID> {
    Optional<EctdVersion> findByVersionNumber(String versionNumber);
    List<EctdVersion> findByActiveTrueOrderByVersionNumberDesc();
}
