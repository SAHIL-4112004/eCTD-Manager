package com.ectd.management.domain;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.UUID;

@Document(collection = "activity_logs")
@CompoundIndexes({
        @CompoundIndex(name = "idx_activity_user_created", def = "{'userId': 1, 'createdAt': -1}"),
        @CompoundIndex(name = "idx_activity_group_created", def = "{'groupId': 1, 'createdAt': -1}")
})
public class ActivityLog {

    @Id
    private String id = UUID.randomUUID().toString();

    private String userId;
    private String userName;
    private String groupId;
    private String groupType;
    private String actionType;
    private String moduleSection;
    private String description;
    private String relatedDocumentId;
    private String relatedSubmissionId;
    private ActivityResult result = ActivityResult.SUCCESS;

    @CreatedDate
    private Instant createdAt = Instant.now();

    public String getId() {
        return id;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public String getUserName() {
        return userName;
    }

    public void setUserName(String userName) {
        this.userName = userName;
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

    public String getRelatedDocumentId() {
        return relatedDocumentId;
    }

    public void setRelatedDocumentId(String relatedDocumentId) {
        this.relatedDocumentId = relatedDocumentId;
    }

    public String getRelatedSubmissionId() {
        return relatedSubmissionId;
    }

    public void setRelatedSubmissionId(String relatedSubmissionId) {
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
