package com.ectd.management.domain;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.UUID;

@Document(collection = "project_members")
public class ProjectMember {

    @Id
    private String id = UUID.randomUUID().toString();

    @Indexed
    private String projectId;

    @Indexed
    private String userId;

    private String memberRole = "VIEWER";

    @CreatedDate
    private Instant addedAt;

    public String getId() {
        return id;
    }

    public String getProjectId() {
        return projectId;
    }

    public void setProjectId(String projectId) {
        this.projectId = projectId;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public String getMemberRole() {
        return memberRole;
    }

    public void setMemberRole(String memberRole) {
        this.memberRole = memberRole;
    }

    public Instant getAddedAt() {
        return addedAt;
    }
}
