package com.ectd.management.domain;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.UUID;

@Document(collection = "ectd_submissions")
public class EctdSubmission {

    @Id
    private String id = UUID.randomUUID().toString();

    @Indexed(unique = true)
    private String submissionCode;

    private String submissionName;
    private String projectName;
    private String submissionType;
    private String version = "1.0";
    private SubmissionStatus status = SubmissionStatus.DRAFT;

    private boolean module1Completed = false;
    private boolean module2Completed = false;
    private boolean module3Completed = false;
    private boolean module4Completed = false;
    private boolean module5Completed = false;

    @Indexed
    private String createdByUserId;

    private String createdByName;
    private String createdByEnrollment;
    private String createdByEmail;
    private String createdByDepartment;

    @Indexed
    private String groupId;

    private String groupType;
    private String groupName;

    private Instant finalizedAt;

    @CreatedDate
    private Instant createdAt = Instant.now();

    @LastModifiedDate
    private Instant updatedAt = Instant.now();

    public String getId() {
        return id;
    }

    public String getSubmissionCode() {
        return submissionCode;
    }

    public void setSubmissionCode(String submissionCode) {
        this.submissionCode = submissionCode;
    }

    public String getSubmissionName() {
        return submissionName;
    }

    public void setSubmissionName(String submissionName) {
        this.submissionName = submissionName;
    }

    public String getProjectName() {
        return projectName;
    }

    public void setProjectName(String projectName) {
        this.projectName = projectName;
    }

    public String getSubmissionType() {
        return submissionType;
    }

    public void setSubmissionType(String submissionType) {
        this.submissionType = submissionType;
    }

    public String getVersion() {
        return version;
    }

    public void setVersion(String version) {
        this.version = version;
    }

    public SubmissionStatus getStatus() {
        return status;
    }

    public void setStatus(SubmissionStatus status) {
        this.status = status;
    }

    public boolean isModule1Completed() {
        return module1Completed;
    }

    public void setModule1Completed(boolean module1Completed) {
        this.module1Completed = module1Completed;
    }

    public boolean isModule2Completed() {
        return module2Completed;
    }

    public void setModule2Completed(boolean module2Completed) {
        this.module2Completed = module2Completed;
    }

    public boolean isModule3Completed() {
        return module3Completed;
    }

    public void setModule3Completed(boolean module3Completed) {
        this.module3Completed = module3Completed;
    }

    public boolean isModule4Completed() {
        return module4Completed;
    }

    public void setModule4Completed(boolean module4Completed) {
        this.module4Completed = module4Completed;
    }

    public boolean isModule5Completed() {
        return module5Completed;
    }

    public void setModule5Completed(boolean module5Completed) {
        this.module5Completed = module5Completed;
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

    public String getCreatedByEnrollment() {
        return createdByEnrollment;
    }

    public void setCreatedByEnrollment(String createdByEnrollment) {
        this.createdByEnrollment = createdByEnrollment;
    }

    public String getCreatedByEmail() {
        return createdByEmail;
    }

    public void setCreatedByEmail(String createdByEmail) {
        this.createdByEmail = createdByEmail;
    }

    public String getCreatedByDepartment() {
        return createdByDepartment;
    }

    public void setCreatedByDepartment(String createdByDepartment) {
        this.createdByDepartment = createdByDepartment;
    }

    public String getGroupId() {
        return groupId;
    }

    public void setGroupId(String groupId) {
        this.groupId = groupId;
    }

    public String getGroupType() {
        return groupType;
    }

    public void setGroupType(String groupType) {
        this.groupType = groupType;
    }

    public String getGroupName() {
        return groupName;
    }

    public void setGroupName(String groupName) {
        this.groupName = groupName;
    }

    public Instant getFinalizedAt() {
        return finalizedAt;
    }

    public void setFinalizedAt(Instant finalizedAt) {
        this.finalizedAt = finalizedAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
