package com.ectd.management.repository;

import com.ectd.management.domain.RegulatoryRegion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RegulatoryRegionRepository extends JpaRepository<RegulatoryRegion, UUID> {
    Optional<RegulatoryRegion> findByCode(String code);
    List<RegulatoryRegion> findByActiveTrueOrderByNameAsc();
}
