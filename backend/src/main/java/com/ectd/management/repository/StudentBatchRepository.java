package com.ectd.management.repository;

import com.ectd.management.domain.StudentBatch;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface StudentBatchRepository extends MongoRepository<StudentBatch, String> {
    Optional<StudentBatch> findByPassoutYear(int passoutYear);
    List<StudentBatch> findAllByOrderByPassoutYearDesc();
}
