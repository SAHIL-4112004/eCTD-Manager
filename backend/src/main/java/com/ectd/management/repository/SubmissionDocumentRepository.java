package com.ectd.management.repository;

import com.ectd.management.domain.SubmissionDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface SubmissionDocumentRepository extends MongoRepository<SubmissionDocument, String> {
    List<SubmissionDocument> findBySubmissionIdOrderByModuleNumberAscFileNameAsc(String submissionId);
}
