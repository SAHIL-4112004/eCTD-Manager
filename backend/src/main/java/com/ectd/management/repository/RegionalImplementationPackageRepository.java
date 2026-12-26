package com.ectd.management.repository;

import com.ectd.management.domain.RegionalImplementationPackage;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface RegionalImplementationPackageRepository extends MongoRepository<RegionalImplementationPackage, String> {
    List<RegionalImplementationPackage> findByRegionIdAndActiveTrueOrderByCreatedAtDesc(String regionId);
    boolean existsByRegionIdAndPackageVersion(String regionId, String packageVersion);
}
