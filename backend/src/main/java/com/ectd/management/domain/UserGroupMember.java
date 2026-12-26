package com.ectd.management.domain;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.UUID;

@Document(collection = "user_group_members")
public class UserGroupMember {

    @Id
    private String id = UUID.randomUUID().toString();

    @Indexed
    private String groupId;

    @Indexed(unique = true)
    private String userId;

    private GroupMemberRole groupRole = GroupMemberRole.CREATE;

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getGroupId() {
        return groupId;
    }

    public void setGroupId(String groupId) {
        this.groupId = groupId;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public GroupMemberRole getGroupRole() {
        return groupRole;
    }

    public void setGroupRole(GroupMemberRole groupRole) {
        this.groupRole = groupRole;
    }
}
