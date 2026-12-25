package com.ectd.management.domain;

import jakarta.persistence.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "ectd_submissions")
@EntityListeners(AuditingEntityListener.class)
public class EctdSubmission {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 60)
    private String submissionCode;

    @Column(nullable = false, length = 200)
    private String submissionName;

    @Column(nullable = false, length = 200)
    private String projectName;

    @Column(nullable = false, length = 80)
    private String submissionType;

    @Column(nullable = false, length = 30)
    private String version = "1.0";

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SubmissionStatus status = SubmissionStatus.DRAFT;

    @Column(nullable = false)
    private boolean module1Completed = false;

    @Column(nullable = false)
    private boolean module2Completed = false;

    @Column(nullable = false)
    private boolean module3Completed = false;

    @Column(nullable = false)
    private boolean module4Completed = false;

    @Column(nullable = false)
    private boolean module5Completed = false;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "created_by_user_id", nullable = false)
    private UserAccount createdBy;

    private UUID groupId;

    @Column(length = 20)
    private String groupType; // BATCH or CUSTOM

    @Column(length = 120)
    private String groupName;

    private Instant finalizedAt;

    @CreatedDate
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @LastModifiedDate
    @Column(nullable = false)
    private Instant updatedAt;

    public UUID getId() {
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

    public UserAccount getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(UserAccount createdBy) {
        this.createdBy = createdBy;
    }

    public UUID getGroupId() {
        return groupId;
    }

    public void setGroupId(UUID groupId) {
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
