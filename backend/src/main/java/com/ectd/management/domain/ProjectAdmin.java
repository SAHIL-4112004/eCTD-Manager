package com.ectd.management.domain;

import jakarta.persistence.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "project_admins")
@EntityListeners(AuditingEntityListener.class)
public class ProjectAdmin {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "project_id", nullable = false)
    private Project project;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "admin_user_id", nullable = false)
    private UserAccount adminUser;

    @CreatedDate
    @Column(nullable = false, updatable = false)
    private Instant assignedAt;

    public UUID getId() {
        return id;
    }

    public Project getProject() {
        return project;
    }

    public void setProject(Project project) {
        this.project = project;
    }

    public UserAccount getAdminUser() {
        return adminUser;
    }

    public void setAdminUser(UserAccount adminUser) {
        this.adminUser = adminUser;
    }

    public Instant getAssignedAt() {
        return assignedAt;
    }
}
