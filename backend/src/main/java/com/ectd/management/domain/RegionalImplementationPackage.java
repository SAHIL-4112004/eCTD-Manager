package com.ectd.management.domain;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.UUID;

@Document(collection = "regional_implementation_packages")
public class RegionalImplementationPackage {

    @Id
    private String id = UUID.randomUUID().toString();

    @Indexed
    private String regionId;

    private String ectdVersionId;
    private String ectdVersionNumber;
    private String packageName;
    private String packageVersion;
    private String m1GuideReference;
    private String controlledVocabularyReference;
    private String validationSpecReference;
    private String oidReference;
    private boolean supportsV322Transition = false;
    private boolean active = true;

    @CreatedDate
    private Instant createdAt = Instant.now();

    public String getId() {
        return id;
    }

    public String getRegionId() {
        return regionId;
    }

    public void setRegionId(String regionId) {
        this.regionId = regionId;
    }

    public String getEctdVersionId() {
        return ectdVersionId;
    }

    public void setEctdVersionId(String ectdVersionId) {
        this.ectdVersionId = ectdVersionId;
    }

    public String getEctdVersionNumber() {
        return ectdVersionNumber;
    }

    public void setEctdVersionNumber(String ectdVersionNumber) {
        this.ectdVersionNumber = ectdVersionNumber;
    }

    public String getPackageName() {
        return packageName;
    }

    public void setPackageName(String packageName) {
        this.packageName = packageName;
    }

    public String getPackageVersion() {
        return packageVersion;
    }

    public void setPackageVersion(String packageVersion) {
        this.packageVersion = packageVersion;
    }

    public String getM1GuideReference() {
        return m1GuideReference;
    }

    public void setM1GuideReference(String m1GuideReference) {
        this.m1GuideReference = m1GuideReference;
    }

    public String getControlledVocabularyReference() {
        return controlledVocabularyReference;
    }

    public void setControlledVocabularyReference(String controlledVocabularyReference) {
        this.controlledVocabularyReference = controlledVocabularyReference;
    }

    public String getValidationSpecReference() {
        return validationSpecReference;
    }

    public void setValidationSpecReference(String validationSpecReference) {
        this.validationSpecReference = validationSpecReference;
    }

    public String getOidReference() {
        return oidReference;
    }

    public void setOidReference(String oidReference) {
        this.oidReference = oidReference;
    }

    public boolean isSupportsV322Transition() {
        return supportsV322Transition;
    }

    public void setSupportsV322Transition(boolean supportsV322Transition) {
        this.supportsV322Transition = supportsV322Transition;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
