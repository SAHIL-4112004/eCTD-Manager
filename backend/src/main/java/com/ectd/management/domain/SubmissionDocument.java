package com.ectd.management.domain;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.UUID;

@Document(collection = "submission_documents")
public class SubmissionDocument {

    @Id
    private String id = UUID.randomUUID().toString();

    @Indexed
    private String submissionId;

    private int moduleNumber;
    private String fileName;
    private String fileType;
    private String googleDriveFileId;
    private String googleDriveUrl;
    private String uploadedByUserId;

    @CreatedDate
    private Instant createdAt = Instant.now();

    public String getId() {
        return id;
    }

    public String getSubmissionId() {
        return submissionId;
    }

    public void setSubmissionId(String submissionId) {
        this.submissionId = submissionId;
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

    public String getUploadedByUserId() {
        return uploadedByUserId;
    }

    public void setUploadedByUserId(String uploadedByUserId) {
        this.uploadedByUserId = uploadedByUserId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
