package com.ectd.management.repository;

import com.ectd.management.domain.ProjectTemplate;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProjectTemplateRepository extends JpaRepository<ProjectTemplate, UUID> {
    List<ProjectTemplate> findByActiveTrueOrderBySortOrderAsc();
    Optional<ProjectTemplate> findByName(String name);
}
