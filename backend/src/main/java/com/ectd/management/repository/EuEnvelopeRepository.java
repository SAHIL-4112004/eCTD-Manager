package com.ectd.management.repository;

import com.ectd.management.domain.EuEnvelope;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface EuEnvelopeRepository extends MongoRepository<EuEnvelope, String> {
    List<EuEnvelope> findByProjectIdOrderByCountryAsc(String projectId);
    Optional<EuEnvelope> findByProjectIdAndCountryIgnoreCase(String projectId, String country);
    void deleteByProjectId(String projectId);
}
