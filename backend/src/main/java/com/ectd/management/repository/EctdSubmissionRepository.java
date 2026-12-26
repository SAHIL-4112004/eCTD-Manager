package com.ectd.management.repository;

import com.ectd.management.domain.EctdSubmission;
import com.ectd.management.domain.SubmissionStatus;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Collection;
import java.util.List;

public interface EctdSubmissionRepository extends MongoRepository<EctdSubmission, String> {
    List<EctdSubmission> findByCreatedByUserIdAndStatusAndModule1CompletedTrueAndModule2CompletedTrueAndModule3CompletedTrueAndModule4CompletedTrueAndModule5CompletedTrueAndFinalizedAtIsNotNullOrderByFinalizedAtDesc(
            String createdByUserId, SubmissionStatus status);

    List<EctdSubmission> findByGroupIdInAndStatusAndModule1CompletedTrueAndModule2CompletedTrueAndModule3CompletedTrueAndModule4CompletedTrueAndModule5CompletedTrueAndFinalizedAtIsNotNullOrderByFinalizedAtDesc(
            Collection<String> groupIds, SubmissionStatus status);
}
