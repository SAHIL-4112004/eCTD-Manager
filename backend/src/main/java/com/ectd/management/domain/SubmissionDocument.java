package com.ectd.management.domain;

import jakarta.persistence.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "submission_documents")
@EntityListeners(AuditingEntityListener.class)
public class SubmissionDocument {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "submission_id", nullable = false)
    private EctdSubmission submission;

    @Column(nullable = false)
    private int moduleNumber;

    @Column(nullable = false, length = 255)
    private String fileName;

    @Column(nullable = false, length = 20)
    private String fileType; // PDF or XML

    @Column(nullable = false, length = 255)
    private String googleDriveFileId;

    @Column(nullable = false, length = 500)
    private String googleDriveUrl;

    @Column(nullable = false)
    private UUID uploadedByUserId;

    @CreatedDate
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    public UUID getId() {
        return id;
    }

    public EctdSubmission getSubmission() {
        return submission;
    }

    public void setSubmission(EctdSubmission submission) {
        this.submission = submission;
    }

    public int getModuleNumber() {
        return moduleNumber;
    }

    public void setModuleNumber(int moduleNumber) {
        this.moduleNumber = moduleNumber;
    }

    public String getFileName() {
        return fileName;
    }

    public void setFileName(String fileName) {
        this.fileName = fileName;
    }

    public String getFileType() {
        return fileType;
    }

    public void setFileType(String fileType) {
        this.fileType = fileType;
    }

    public String getGoogleDriveFileId() {
        return googleDriveFileId;
    }

    public void setGoogleDriveFileId(String googleDriveFileId) {
        this.googleDriveFileId = googleDriveFileId;
    }

    public String getGoogleDriveUrl() {
        return googleDriveUrl;
    }

    public void setGoogleDriveUrl(String googleDriveUrl) {
        this.googleDriveUrl = googleDriveUrl;
    }

    public UUID getUploadedByUserId() {
        return uploadedByUserId;
    }

    public void setUploadedByUserId(UUID uploadedByUserId) {
        this.uploadedByUserId = uploadedByUserId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
