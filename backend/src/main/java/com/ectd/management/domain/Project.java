package com.ectd.management.domain;

import jakarta.persistence.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
        name = "projects",
        uniqueConstraints = @UniqueConstraint(columnNames = {"client_id", "project_name"})
)
@EntityListeners(AuditingEntityListener.class)
public class Project {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 50)
    private String projectCode;

    @Column(name = "project_name", nullable = false, length = 180)
    private String projectName;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "region_id", nullable = false)
    private RegulatoryRegion region;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "ectd_version_id", nullable = false)
    private EctdVersion ectdVersion;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "regional_package_id", nullable = false)
    private RegionalImplementationPackage regionalPackage;

    @Column(nullable = false, length = 60)
    private String ectdVersionSnapshot;

    @Column(nullable = false, length = 80)
    private String regionalPackageVersionSnapshot;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "publish_type_id", nullable = false)
    private PublishType publishType;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "department_id", nullable = false)
    private Department department;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "client_id", nullable = false)
    private Client client;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "project_type_id", nullable = false)
    private ProjectType projectType;

    @Column(name = "template_name", nullable = false, length = 120)
    private String templateName = "US-v4.0";

    @Column(name = "application_center", length = 50)
    private String applicationCenter;

    @Column(name = "application_type", length = 80)
    private String applicationType;

    @Column(name = "submission_type", length = 120)
    private String submissionType;

    @Column(length = 1000)
    private String remarks;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "default_admin_id", nullable = false)
    private UserAccount defaultAdmin;

    @Column(nullable = false)
    private boolean copyUserRights = false;

    @Column(nullable = false, length = 30)
    private String status = "ACTIVE";

    @Column(nullable = false)
    private boolean isDemo = false;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "created_by_user_id", nullable = false)
    private UserAccount createdBy;

    @CreatedDate
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @LastModifiedDate
    @Column(nullable = false)
    private Instant updatedAt;

    public UUID getId() {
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

    public RegulatoryRegion getRegion() {
        return region;
    }

    public void setRegion(RegulatoryRegion region) {
        this.region = region;
    }

    public EctdVersion getEctdVersion() {
        return ectdVersion;
    }

    public void setEctdVersion(EctdVersion ectdVersion) {
        this.ectdVersion = ectdVersion;
    }

    public RegionalImplementationPackage getRegionalPackage() {
        return regionalPackage;
    }

    public void setRegionalPackage(RegionalImplementationPackage regionalPackage) {
        this.regionalPackage = regionalPackage;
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

    public PublishType getPublishType() {
        return publishType;
    }

    public void setPublishType(PublishType publishType) {
        this.publishType = publishType;
    }

    public Department getDepartment() {
        return department;
    }

    public void setDepartment(Department department) {
        this.department = department;
    }

    public Client getClient() {
        return client;
    }

    public void setClient(Client client) {
        this.client = client;
    }

    public ProjectType getProjectType() {
        return projectType;
    }

    public void setProjectType(ProjectType projectType) {
        this.projectType = projectType;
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

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }

    public UserAccount getDefaultAdmin() {
        return defaultAdmin;
    }

    public void setDefaultAdmin(UserAccount defaultAdmin) {
        this.defaultAdmin = defaultAdmin;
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

    public UserAccount getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(UserAccount createdBy) {
        this.createdBy = createdBy;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
