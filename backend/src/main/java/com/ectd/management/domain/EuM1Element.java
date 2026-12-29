package com.ectd.management.domain;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "eu_m1_elements")
public class EuM1Element {

    @Id
    private String elementKey;

    private String sectionNumber;
    private String displayLabel;
    private String xmlElementName;
    private String parentKey;
    private String folderPath;
    private String filePattern;
    private M1LeavesType leavesType;
    private boolean mandatory;
    private boolean countryRequired;
    private boolean languageRequired;
    private boolean pidocRequired;
    private String notes;

    @Indexed
    private int sortOrder;

    private String allowedFormats = "PDF,XML";

    public String getElementKey() {
        return elementKey;
    }

    public void setElementKey(String elementKey) {
        this.elementKey = elementKey;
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

    public String getXmlElementName() {
        return xmlElementName;
    }

    public void setXmlElementName(String xmlElementName) {
        this.xmlElementName = xmlElementName;
    }

    public String getParentKey() {
        return parentKey;
    }

    public void setParentKey(String parentKey) {
        this.parentKey = parentKey;
    }

    public String getFolderPath() {
        return folderPath;
    }

    public void setFolderPath(String folderPath) {
        this.folderPath = folderPath;
    }

    public String getFilePattern() {
        return filePattern;
    }

    public void setFilePattern(String filePattern) {
        this.filePattern = filePattern;
    }

    public M1LeavesType getLeavesType() {
        return leavesType;
    }

    public void setLeavesType(M1LeavesType leavesType) {
        this.leavesType = leavesType;
    }

    public boolean isMandatory() {
        return mandatory;
    }

    public void setMandatory(boolean mandatory) {
        this.mandatory = mandatory;
    }

    public boolean isCountryRequired() {
        return countryRequired;
    }

    public void setCountryRequired(boolean countryRequired) {
        this.countryRequired = countryRequired;
    }

    public boolean isLanguageRequired() {
        return languageRequired;
    }

    public void setLanguageRequired(boolean languageRequired) {
        this.languageRequired = languageRequired;
    }

    public boolean isPidocRequired() {
        return pidocRequired;
    }

    public void setPidocRequired(boolean pidocRequired) {
        this.pidocRequired = pidocRequired;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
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
