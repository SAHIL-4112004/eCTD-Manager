package com.ectd.management.repository;

import com.ectd.management.domain.ProjectType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ProjectTypeRepository extends JpaRepository<ProjectType, UUID> {
    List<ProjectType> findByActiveTrueOrderByNameAsc();
    boolean existsByNameIgnoreCase(String name);
}
