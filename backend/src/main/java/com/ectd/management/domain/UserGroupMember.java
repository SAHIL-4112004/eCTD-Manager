package com.ectd.management.domain;

import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(
        name = "user_group_members",
        uniqueConstraints = @UniqueConstraint(columnNames = {"user_id"})
)
public class UserGroupMember {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "group_id", nullable = false)
    private UserGroup group;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private UserAccount user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private GroupMemberRole groupRole = GroupMemberRole.CREATE;

    public UUID getId() {
        return id;
    }

    public UserGroup getGroup() {
        return group;
    }

    public void setGroup(UserGroup group) {
        this.group = group;
    }

    public UserAccount getUser() {
        return user;
    }

    public void setUser(UserAccount user) {
        this.user = user;
    }

    public GroupMemberRole getGroupRole() {
        return groupRole;
    }

    public void setGroupRole(GroupMemberRole groupRole) {
        this.groupRole = groupRole;
    }
}
