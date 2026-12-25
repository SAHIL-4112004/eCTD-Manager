package com.ectd.management.domain;

import jakarta.persistence.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "activity_logs", indexes = {
        @Index(name = "idx_activity_user_created", columnList = "userId, createdAt"),
        @Index(name = "idx_activity_group_created", columnList = "groupId, createdAt")
})
@EntityListeners(AuditingEntityListener.class)
public class ActivityLog {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    @Column(nullable = false, length = 150)
    private String userName;

    private UUID groupId;

    @Column(length = 20)
    private String groupType;

    @Column(nullable = false, length = 80)
    private String actionType;

    @Column(nullable = false, length = 60)
    private String moduleSection;

    @Column(nullable = false, length = 500)
    private String description;

    private UUID relatedDocumentId;

    private UUID relatedSubmissionId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ActivityResult result = ActivityResult.SUCCESS;

    @CreatedDate
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    public UUID getId() {
        return id;
    }

    public UUID getUserId() {
        return userId;
    }

    public void setUserId(UUID userId) {
        this.userId = userId;
    }

    public String getUserName() {
        return userName;
    }

    public void setUserName(String userName) {
        this.userName = userName;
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

    public String getActionType() {
        return actionType;
    }

    public void setActionType(String actionType) {
        this.actionType = actionType;
    }

    public String getModuleSection() {
        return moduleSection;
    }

    public void setModuleSection(String moduleSection) {
        this.moduleSection = moduleSection;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public UUID getRelatedDocumentId() {
        return relatedDocumentId;
    }

    public void setRelatedDocumentId(UUID relatedDocumentId) {
        this.relatedDocumentId = relatedDocumentId;
    }

    public UUID getRelatedSubmissionId() {
        return relatedSubmissionId;
    }

    public void setRelatedSubmissionId(UUID relatedSubmissionId) {
        this.relatedSubmissionId = relatedSubmissionId;
    }

    public ActivityResult getResult() {
        return result;
    }

    public void setResult(ActivityResult result) {
        this.result = result;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
