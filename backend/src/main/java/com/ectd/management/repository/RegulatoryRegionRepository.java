package com.ectd.management.repository;

import com.ectd.management.domain.RegulatoryRegion;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface RegulatoryRegionRepository extends MongoRepository<RegulatoryRegion, String> {
    Optional<RegulatoryRegion> findByCode(String code);
    List<RegulatoryRegion> findByActiveTrueOrderByNameAsc();
}
