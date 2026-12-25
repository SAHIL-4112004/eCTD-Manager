package com.ectd.management.repository;

import com.ectd.management.domain.RegionalImplementationPackage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface RegionalImplementationPackageRepository extends JpaRepository<RegionalImplementationPackage, UUID> {
    List<RegionalImplementationPackage> findByRegionIdAndActiveTrueOrderByCreatedAtDesc(UUID regionId);
    boolean existsByRegionIdAndPackageVersion(UUID regionId, String packageVersion);
}
