package com.ectd.management.repository;

import com.ectd.management.domain.PublishType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface PublishTypeRepository extends JpaRepository<PublishType, UUID> {
    List<PublishType> findByActiveTrueOrderByNameAsc();
    boolean existsByNameIgnoreCase(String name);
}
