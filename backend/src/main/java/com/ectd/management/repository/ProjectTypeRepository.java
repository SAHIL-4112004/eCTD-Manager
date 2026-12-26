package com.ectd.management.repository;

import com.ectd.management.domain.ProjectType;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ProjectTypeRepository extends MongoRepository<ProjectType, String> {
    List<ProjectType> findByActiveTrueOrderByNameAsc();
    boolean existsByNameIgnoreCase(String name);
}
