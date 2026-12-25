package com.ectd.management.repository;

import com.ectd.management.domain.StudentBatch;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface StudentBatchRepository extends JpaRepository<StudentBatch, UUID> {
    Optional<StudentBatch> findByPassoutYear(int passoutYear);
    List<StudentBatch> findAllByOrderByPassoutYearDesc();
}
