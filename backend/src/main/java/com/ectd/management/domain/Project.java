package com.ectd.management.domain;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.UUID;

@Document(collection = "projects")
@CompoundIndex(name = "uk_projects_client_name", def = "{'clientId': 1, 'projectName': 1}", unique = true)
public class Project {

    @Id
    private String id = UUID.randomUUID().toString();

    @Indexed(unique = true)
    private String projectCode;

    private String projectName;

    private String regionId;
    private String regionCode;
    private String regionName;

    private String ectdVersionId;
    private String regionalPackageId;
    private String regionalPackageName;
    private String ectdVersionSnapshot;
    private String regionalPackageVersionSnapshot;

    private String publishTypeId;
    private String publishTypeName;

    private String departmentId;
    private String departmentName;

    private String clientId;
    private String clientName;

    private String projectTypeId;
    private String projectTypeName;

    private String templateName = "US-v4.0";
    private String applicationCenter;
    private String applicationType;
    private String submissionType;

    private String remarks;

    private String defaultAdminId;
    private String defaultAdminName;

    private boolean copyUserRights = false;
    private String status = "ACTIVE";
    private boolean isDemo = false;

    @Indexed
    private String createdByUserId;
    private String createdByName;

    @CreatedDate
    private Instant createdAt = Instant.now();

    @LastModifiedDate
    private Instant updatedAt = Instant.now();

    public String getId() {
        return id;
    }

    public String getProjectCode() {
        return projectCode;
    }

    public void setProjectCode(String projectCode) {
        this.projectCode = projectCode;
    }

    public String getProjectName() {
        return projectName;
    }

    public void setProjectName(String projectName) {
        this.projectName = projectName;
    }

    public String getRegionId() {
        return regionId;
    }

    public void setRegionId(String regionId) {
        this.regionId = regionId;
    }

    public String getRegionCode() {
        return regionCode;
    }

    public void setRegionCode(String regionCode) {
        this.regionCode = regionCode;
    }

    public String getRegionName() {
        return regionName;
    }

    public void setRegionName(String regionName) {
        this.regionName = regionName;
    }

    public String getEctdVersionId() {
        return ectdVersionId;
    }

    public void setEctdVersionId(String ectdVersionId) {
        this.ectdVersionId = ectdVersionId;
    }

    public String getRegionalPackageId() {
        return regionalPackageId;
    }

    public void setRegionalPackageId(String regionalPackageId) {
        this.regionalPackageId = regionalPackageId;
    }

    public String getRegionalPackageName() {
        return regionalPackageName;
    }

    public void setRegionalPackageName(String regionalPackageName) {
        this.regionalPackageName = regionalPackageName;
    }

    public String getEctdVersionSnapshot() {
        return ectdVersionSnapshot;
    }

    public void setEctdVersionSnapshot(String ectdVersionSnapshot) {
        this.ectdVersionSnapshot = ectdVersionSnapshot;
    }

    public String getRegionalPackageVersionSnapshot() {
        return regionalPackageVersionSnapshot;
    }

    public void setRegionalPackageVersionSnapshot(String regionalPackageVersionSnapshot) {
        this.regionalPackageVersionSnapshot = regionalPackageVersionSnapshot;
    }

    public String getPublishTypeId() {
        return publishTypeId;
    }

    public void setPublishTypeId(String publishTypeId) {
        this.publishTypeId = publishTypeId;
    }

    public String getPublishTypeName() {
        return publishTypeName;
    }

    public void setPublishTypeName(String publishTypeName) {
        this.publishTypeName = publishTypeName;
    }

    public String getDepartmentId() {
        return departmentId;
    }

    public void setDepartmentId(String departmentId) {
        this.departmentId = departmentId;
    }

    public String getDepartmentName() {
        return departmentName;
    }

    public void setDepartmentName(String departmentName) {
        this.departmentName = departmentName;
    }

    public String getClientId() {
        return clientId;
    }

    public void setClientId(String clientId) {
        this.clientId = clientId;
    }

    public String getClientName() {
        return clientName;
    }

    public void setClientName(String clientName) {
        this.clientName = clientName;
    }

    public String getProjectTypeId() {
        return projectTypeId;
    }

    public void setProjectTypeId(String projectTypeId) {
        this.projectTypeId = projectTypeId;
    }

    public String getProjectTypeName() {
        return projectTypeName;
    }

    public void setProjectTypeName(String projectTypeName) {
        this.projectTypeName = projectTypeName;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }

    public String getDefaultAdminId() {
        return defaultAdminId;
    }

    public void setDefaultAdminId(String defaultAdminId) {
        this.defaultAdminId = defaultAdminId;
    }

    public String getDefaultAdminName() {
        return defaultAdminName;
    }

    public void setDefaultAdminName(String defaultAdminName) {
        this.defaultAdminName = defaultAdminName;
    }

    public boolean isCopyUserRights() {
        return copyUserRights;
    }

    public void setCopyUserRights(boolean copyUserRights) {
        this.copyUserRights = copyUserRights;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public boolean isDemo() {
        return isDemo;
    }

    public void setDemo(boolean demo) {
        isDemo = demo;
    }

    public String getCreatedByUserId() {
        return createdByUserId;
    }

    public void setCreatedByUserId(String createdByUserId) {
        this.createdByUserId = createdByUserId;
    }

    public String getCreatedByName() {
        return createdByName;
    }

    public void setCreatedByName(String createdByName) {
        this.createdByName = createdByName;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public String getTemplateName() {
        return templateName;
    }

    public void setTemplateName(String templateName) {
        this.templateName = templateName;
    }

    public String getApplicationCenter() {
        return applicationCenter;
    }

    public void setApplicationCenter(String applicationCenter) {
        this.applicationCenter = applicationCenter;
    }

    public String getApplicationType() {
        return applicationType;
    }

    public void setApplicationType(String applicationType) {
        this.applicationType = applicationType;
    }

    public String getSubmissionType() {
        return submissionType;
    }

    public void setSubmissionType(String submissionType) {
        this.submissionType = submissionType;
    }
}
