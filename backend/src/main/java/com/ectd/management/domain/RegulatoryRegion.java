package com.ectd.management.domain;

import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "regulatory_regions")
public class RegulatoryRegion {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 30)
    private String code; // US_FDA, JP_PMDA, EU_EMA

    @Column(nullable = false, unique = true, length = 120)
    private String name;

    @Column(nullable = false, length = 150)
    private String authorityName;

    @Column(nullable = false, length = 500)
    private String referenceUrl;

    @Column(nullable = false)
    private boolean active = true;

    public UUID getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getAuthorityName() {
        return authorityName;
    }

    public void setAuthorityName(String authorityName) {
        this.authorityName = authorityName;
    }

    public String getReferenceUrl() {
        return referenceUrl;
    }

    public void setReferenceUrl(String referenceUrl) {
        this.referenceUrl = referenceUrl;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }
}
