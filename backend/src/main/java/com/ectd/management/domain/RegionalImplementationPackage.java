package com.ectd.management.domain;

import jakarta.persistence.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "regional_implementation_packages")
@EntityListeners(AuditingEntityListener.class)
public class RegionalImplementationPackage {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "region_id", nullable = false)
    private RegulatoryRegion region;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "ectd_version_id", nullable = false)
    private EctdVersion ectdVersion;

    @Column(nullable = false, length = 150)
    private String packageName;

    @Column(nullable = false, length = 60)
    private String packageVersion;

    @Column(length = 300)
    private String m1GuideReference;

    @Column(length = 300)
    private String controlledVocabularyReference;

    @Column(length = 300)
    private String validationSpecReference;

    @Column(length = 300)
    private String oidReference;

    @Column(nullable = false)
    private boolean supportsV322Transition = false;

    @Column(nullable = false)
    private boolean active = true;

    @CreatedDate
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    public UUID getId() {
        return id;
    }

    public RegulatoryRegion getRegion() {
        return region;
    }

    public void setRegion(RegulatoryRegion region) {
        this.region = region;
    }

    public EctdVersion getEctdVersion() {
        return ectdVersion;
    }

    public void setEctdVersion(EctdVersion ectdVersion) {
        this.ectdVersion = ectdVersion;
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
