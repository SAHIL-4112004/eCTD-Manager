package com.ectd.management.domain;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.UUID;

@Document(collection = "project_templates")
public class ProjectTemplate {

    @Id
    private String id = UUID.randomUUID().toString();

    @Indexed(unique = true)
    private String name;

    private String ectdVersionNumber;

    private String regionCode; // US_FDA, EU_EMA, JP_PMDA

    private int sortOrder = 0;

    private boolean active = true;

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEctdVersionNumber() {
        return ectdVersionNumber;
    }

    public void setEctdVersionNumber(String ectdVersionNumber) {
        this.ectdVersionNumber = ectdVersionNumber;
    }

    public String getRegionCode() {
        return regionCode;
    }

    public void setRegionCode(String regionCode) {
        this.regionCode = regionCode;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    public void setSortOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }
}
