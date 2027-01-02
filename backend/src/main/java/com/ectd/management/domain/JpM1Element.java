package com.ectd.management.domain;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "jp_m1_elements")
public class JpM1Element {

    @Id
    private String ectdElementId;

    private String sectionNumber;
    private String displayLabel;
    private String parentElementId;
    private M1LeavesType leavesType;

    @Indexed
    private int sortOrder;

    private String allowedFormats = "PDF,XML";

    public String getEctdElementId() {
        return ectdElementId;
    }

    public void setEctdElementId(String ectdElementId) {
        this.ectdElementId = ectdElementId;
    }

    public String getSectionNumber() {
        return sectionNumber;
    }

    public void setSectionNumber(String sectionNumber) {
        this.sectionNumber = sectionNumber;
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
