package com.ectd.management.repository;

import com.ectd.management.domain.EctdSubmission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface EctdSubmissionRepository extends JpaRepository<EctdSubmission, UUID> {

    @Query("""
        SELECT s FROM EctdSubmission s
        WHERE s.createdBy.id = :userId
          AND s.status = com.ectd.management.domain.SubmissionStatus.FINALIZED
          AND s.module1Completed = true
          AND s.module2Completed = true
          AND s.module3Completed = true
          AND s.module4Completed = true
          AND s.module5Completed = true
          AND s.finalizedAt IS NOT NULL
        ORDER BY s.finalizedAt DESC
        """)
    List<EctdSubmission> findFinalizedByCreator(@Param("userId") UUID userId);

    @Query("""
        SELECT s FROM EctdSubmission s
        WHERE s.groupId IN :groupIds
          AND s.status = com.ectd.management.domain.SubmissionStatus.FINALIZED
          AND s.module1Completed = true
          AND s.module2Completed = true
          AND s.module3Completed = true
          AND s.module4Completed = true
          AND s.module5Completed = true
          AND s.finalizedAt IS NOT NULL
        ORDER BY s.finalizedAt DESC
        """)
    List<EctdSubmission> findFinalizedByGroupIds(@Param("groupIds") Collection<UUID> groupIds);
}
