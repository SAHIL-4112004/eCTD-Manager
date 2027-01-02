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

    // EU (EMA) project-level configuration
    private String euProcedureType;
    private String euApplicationCategory;
    private String euApplicationType;
    private String euSubmissionType;
    private String euProcedureNumber;
    private String euProductName;
    private String euInn;
    private String euMah;
    private String euRms;
    private java.util.List<String> euCms;
    private String euRegulatoryActivity;
    private String euRelatedSequence;
    private String euSequenceNumber;

    // Japan (PMDA) project-level configuration
    private String jpApplicationCategory;
    private String jpSubmissionType;
    private String jpReceiptNumber;
    private String jpApplicationNumber;
    private String jpProductName;
    private String jpGenericName;
    private String jpApplicantName;
    private String jpSubmissionClassification;
    private String jpSequenceNumber;
    private String jpPreviousSequence;
    private String jpSubmissionRoute;
    private String jpReviewStatus;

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

    public String getEuProcedureType() {
        return euProcedureType;
    }

    public void setEuProcedureType(String euProcedureType) {
        this.euProcedureType = euProcedureType;
    }

    public String getEuApplicationCategory() {
        return euApplicationCategory;
    }

    public void setEuApplicationCategory(String euApplicationCategory) {
        this.euApplicationCategory = euApplicationCategory;
    }

    public String getEuApplicationType() {
        return euApplicationType;
    }

    public void setEuApplicationType(String euApplicationType) {
        this.euApplicationType = euApplicationType;
    }

    public String getEuSubmissionType() {
        return euSubmissionType;
    }

    public void setEuSubmissionType(String euSubmissionType) {
        this.euSubmissionType = euSubmissionType;
    }

    public String getEuProcedureNumber() {
        return euProcedureNumber;
    }

    public void setEuProcedureNumber(String euProcedureNumber) {
        this.euProcedureNumber = euProcedureNumber;
    }

    public String getEuProductName() {
        return euProductName;
    }

    public void setEuProductName(String euProductName) {
        this.euProductName = euProductName;
    }

    public String getEuInn() {
        return euInn;
    }

    public void setEuInn(String euInn) {
        this.euInn = euInn;
    }

    public String getEuMah() {
        return euMah;
    }

    public void setEuMah(String euMah) {
        this.euMah = euMah;
    }

    public String getEuRms() {
        return euRms;
    }

    public void setEuRms(String euRms) {
        this.euRms = euRms;
    }

    public java.util.List<String> getEuCms() {
        return euCms;
    }

    public void setEuCms(java.util.List<String> euCms) {
        this.euCms = euCms;
    }

    public String getEuRegulatoryActivity() {
        return euRegulatoryActivity;
    }

    public void setEuRegulatoryActivity(String euRegulatoryActivity) {
        this.euRegulatoryActivity = euRegulatoryActivity;
    }

    public String getEuRelatedSequence() {
        return euRelatedSequence;
    }

    public void setEuRelatedSequence(String euRelatedSequence) {
        this.euRelatedSequence = euRelatedSequence;
    }

    public String getEuSequenceNumber() {
        return euSequenceNumber;
    }

    public void setEuSequenceNumber(String euSequenceNumber) {
        this.euSequenceNumber = euSequenceNumber;
    }

    public String getJpApplicationCategory() {
        return jpApplicationCategory;
    }

    public void setJpApplicationCategory(String jpApplicationCategory) {
        this.jpApplicationCategory = jpApplicationCategory;
    }

    public String getJpSubmissionType() {
        return jpSubmissionType;
    }

    public void setJpSubmissionType(String jpSubmissionType) {
        this.jpSubmissionType = jpSubmissionType;
    }

    public String getJpReceiptNumber() {
        return jpReceiptNumber;
    }

    public void setJpReceiptNumber(String jpReceiptNumber) {
        this.jpReceiptNumber = jpReceiptNumber;
    }

    public String getJpApplicationNumber() {
        return jpApplicationNumber;
    }

    public void setJpApplicationNumber(String jpApplicationNumber) {
        this.jpApplicationNumber = jpApplicationNumber;
    }

    public String getJpProductName() {
        return jpProductName;
    }

    public void setJpProductName(String jpProductName) {
        this.jpProductName = jpProductName;
    }

    public String getJpGenericName() {
        return jpGenericName;
    }

    public void setJpGenericName(String jpGenericName) {
        this.jpGenericName = jpGenericName;
    }

    public String getJpApplicantName() {
        return jpApplicantName;
    }

    public void setJpApplicantName(String jpApplicantName) {
        this.jpApplicantName = jpApplicantName;
    }

    public String getJpSubmissionClassification() {
        return jpSubmissionClassification;
    }

    public void setJpSubmissionClassification(String jpSubmissionClassification) {
        this.jpSubmissionClassification = jpSubmissionClassification;
    }

    public String getJpSequenceNumber() {
        return jpSequenceNumber;
    }

    public void setJpSequenceNumber(String jpSequenceNumber) {
        this.jpSequenceNumber = jpSequenceNumber;
    }

    public String getJpPreviousSequence() {
        return jpPreviousSequence;
    }

    public void setJpPreviousSequence(String jpPreviousSequence) {
        this.jpPreviousSequence = jpPreviousSequence;
    }

    public String getJpSubmissionRoute() {
        return jpSubmissionRoute;
    }

    public void setJpSubmissionRoute(String jpSubmissionRoute) {
        this.jpSubmissionRoute = jpSubmissionRoute;
    }

    public String getJpReviewStatus() {
        return jpReviewStatus;
    }

    public void setJpReviewStatus(String jpReviewStatus) {
        this.jpReviewStatus = jpReviewStatus;
    }
}
