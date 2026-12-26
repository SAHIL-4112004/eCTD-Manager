package com.ectd.management.repository;

import com.ectd.management.domain.Department;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface DepartmentRepository extends MongoRepository<Department, String> {
    List<Department> findByActiveTrueOrderByNameAsc();
    boolean existsByNameIgnoreCaseOrCodeIgnoreCase(String name, String code);
}
