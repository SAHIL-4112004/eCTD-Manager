package com.ectd.management.domain;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.UUID;

@Document(collection = "project_sequences")
@CompoundIndex(
        name = "uk_project_lifecycle_seq",
        def = "{'projectId': 1, 'lifecycleKey': 1, 'sequenceNumber': 1}",
        unique = true
)
public class ProjectSequence {

    @Id
    private String id = UUID.randomUUID().toString();

    @Indexed
    private String projectId;
    private String regionCode;
    private String ectdVersion;
    private String lifecycleKey;
    private String sequenceNumber;
    private String relatedSequenceNumber;
    private String submissionType;
    private String regulatoryActivity;
    private String status = "CREATED";
    private String createdByEmail;
    private Instant createdAt = Instant.now();

    public String getId() {
        return id;
    }

    public String getProjectId() {
        return projectId;
    }

    public void setProjectId(String projectId) {
        this.projectId = projectId;
    }

    public String getRegionCode() {
        return regionCode;
    }

    public void setRegionCode(String regionCode) {
        this.regionCode = regionCode;
    }

    public String getEctdVersion() {
        return ectdVersion;
    }

    public void setEctdVersion(String ectdVersion) {
        this.ectdVersion = ectdVersion;
    }

    public String getLifecycleKey() {
        return lifecycleKey;
    }

    public void setLifecycleKey(String lifecycleKey) {
        this.lifecycleKey = lifecycleKey;
    }

    public String getSequenceNumber() {
        return sequenceNumber;
    }

    public void setSequenceNumber(String sequenceNumber) {
        this.sequenceNumber = sequenceNumber;
    }

    public String getRelatedSequenceNumber() {
        return relatedSequenceNumber;
    }

    public void setRelatedSequenceNumber(String relatedSequenceNumber) {
        this.relatedSequenceNumber = relatedSequenceNumber;
    }

    public String getSubmissionType() {
        return submissionType;
    }

    public void setSubmissionType(String submissionType) {
        this.submissionType = submissionType;
    }

    public String getRegulatoryActivity() {
        return regulatoryActivity;
    }

    public void setRegulatoryActivity(String regulatoryActivity) {
        this.regulatoryActivity = regulatoryActivity;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getCreatedByEmail() {
        return createdByEmail;
    }

    public void setCreatedByEmail(String createdByEmail) {
        this.createdByEmail = createdByEmail;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
