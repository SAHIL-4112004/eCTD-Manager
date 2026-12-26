package com.ectd.management.repository;

import com.ectd.management.domain.ProjectTemplate;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface ProjectTemplateRepository extends MongoRepository<ProjectTemplate, String> {
    List<ProjectTemplate> findByActiveTrueOrderBySortOrderAsc();
    Optional<ProjectTemplate> findByName(String name);
}
