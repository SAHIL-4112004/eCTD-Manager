package com.ectd.management.domain;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.UUID;

@Document(collection = "eu_envelopes")
@CompoundIndex(name = "uk_eu_env_project_country", def = "{'projectId': 1, 'country': 1}", unique = true)
public class EuEnvelope {

    @Id
    private String id = UUID.randomUUID().toString();

    @Indexed
    private String projectId;

    private String envelopeIdentifier = UUID.randomUUID().toString();
    private String country; // e.g. ema, de, fr, edqm (never "common")
    private String agencyCode; // e.g. EU-EMA, DE-BFARM
    private String procedureType; // centralised, national, mutual-recognition, decentralised
    private String submissionType; // maa, var-type1a, etc.
    private String submissionMode; // single, grouping, worksharing (optional)
    private String submissionNumber; // optional
    private String procedureTrackingNumber; // e.g. EMEA/H/C/000123
    private String submissionUnitType; // initial, validation-response, response, etc.
    private String applicant;
    private String inventedName;
    private String inn;
    private String sequence = "0000";
    private String relatedSequence = "0000";
    private String submissionDescription;

    private String updatedByEmail;
    private Instant createdAt = Instant.now();
    private Instant updatedAt = Instant.now();

    public String getId() {
        return id;
    }

    public String getProjectId() {
        return projectId;
    }

    public void setProjectId(String projectId) {
        this.projectId = projectId;
    }

    public String getEnvelopeIdentifier() {
        return envelopeIdentifier;
    }

    public void setEnvelopeIdentifier(String envelopeIdentifier) {
        this.envelopeIdentifier = envelopeIdentifier;
    }

    public String getCountry() {
        return country;
    }

    public void setCountry(String country) {
        this.country = country;
    }

    public String getAgencyCode() {
        return agencyCode;
    }

    public void setAgencyCode(String agencyCode) {
        this.agencyCode = agencyCode;
    }

    public String getProcedureType() {
        return procedureType;
    }

    public void setProcedureType(String procedureType) {
        this.procedureType = procedureType;
    }

    public String getSubmissionType() {
        return submissionType;
    }

    public void setSubmissionType(String submissionType) {
        this.submissionType = submissionType;
    }

    public String getSubmissionMode() {
        return submissionMode;
    }

    public void setSubmissionMode(String submissionMode) {
        this.submissionMode = submissionMode;
    }

    public String getSubmissionNumber() {
        return submissionNumber;
    }

    public void setSubmissionNumber(String submissionNumber) {
        this.submissionNumber = submissionNumber;
    }

    public String getProcedureTrackingNumber() {
        return procedureTrackingNumber;
    }

    public void setProcedureTrackingNumber(String procedureTrackingNumber) {
        this.procedureTrackingNumber = procedureTrackingNumber;
    }

    public String getSubmissionUnitType() {
        return submissionUnitType;
    }

    public void setSubmissionUnitType(String submissionUnitType) {
        this.submissionUnitType = submissionUnitType;
    }

    public String getApplicant() {
        return applicant;
    }

    public void setApplicant(String applicant) {
        this.applicant = applicant;
    }

    public String getInventedName() {
        return inventedName;
    }

    public void setInventedName(String inventedName) {
        this.inventedName = inventedName;
    }

    public String getInn() {
        return inn;
    }

    public void setInn(String inn) {
        this.inn = inn;
    }

    public String getSequence() {
        return sequence;
    }

    public void setSequence(String sequence) {
        this.sequence = sequence;
    }

    public String getRelatedSequence() {
        return relatedSequence;
    }

    public void setRelatedSequence(String relatedSequence) {
        this.relatedSequence = relatedSequence;
    }

    public String getSubmissionDescription() {
        return submissionDescription;
    }

    public void setSubmissionDescription(String submissionDescription) {
        this.submissionDescription = submissionDescription;
    }

    public String getUpdatedByEmail() {
        return updatedByEmail;
    }

    public void setUpdatedByEmail(String updatedByEmail) {
        this.updatedByEmail = updatedByEmail;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
