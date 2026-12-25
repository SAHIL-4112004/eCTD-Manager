package com.ectd.management.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "usa_m1_elements")
public class UsaM1Element {

    @Id
    @Column(name = "ectd_element_id", nullable = false, length = 180)
    private String ectdElementId;

    @Column(nullable = false, length = 220)
    private String displayLabel;

    @Column(length = 180)
    private String parentElementId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private M1LeavesType leavesType;

    @Column(nullable = false)
    private int sortOrder;

    @Column(nullable = false, length = 120)
    private String allowedFormats = "PDF,XML";

    public String getEctdElementId() {
        return ectdElementId;
    }

    public void setEctdElementId(String ectdElementId) {
        this.ectdElementId = ectdElementId;
    }

    public String getDisplayLabel() {
        return displayLabel;
    }

    public void setDisplayLabel(String displayLabel) {
        this.displayLabel = displayLabel;
    }

    public String getParentElementId() {
        return parentElementId;
    }

    public void setParentElementId(String parentElementId) {
        this.parentElementId = parentElementId;
    }

    public M1LeavesType getLeavesType() {
        return leavesType;
    }

    public void setLeavesType(M1LeavesType leavesType) {
        this.leavesType = leavesType;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    public void setSortOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }

    public String getAllowedFormats() {
        return allowedFormats;
    }

    public void setAllowedFormats(String allowedFormats) {
        this.allowedFormats = allowedFormats;
    }
}
