package com.ectd.management.domain;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.UUID;

@Document(collection = "m1_documents")
@CompoundIndex(name = "idx_m1doc_project_element", def = "{'projectId': 1, 'ectdElementId': 1}")
public class M1Document {

    @Id
    private String id = UUID.randomUUID().toString();

    private String projectId;
    private String moduleId = "M1_USA";
    private String ectdElementId;
    private String originalFilename;
    private String storedFilename;
    private String mimeType;
    private long fileSize;
    private String googleDriveFileId;
    private String googleDriveFolderId;
    private String uploadedByUserId;
    private String uploadedByName;

    @CreatedDate
    private Instant uploadedAt;

    private int documentVersion = 1;
    private boolean isCurrentVersion = true;
    private String previousVersionId;
    private M1DocumentStatus documentStatus = M1DocumentStatus.UPLOADED;

    // EU Module 1 metadata (nullable for USA documents)
    private String countryCode;
    private String languageCode;
    private String pidocType;
    private String checksum;
    private String checksumType;
    private String sequenceNumber;
    private String leafOperation;
    private String leafTitle;

    public String getId() {
        return id;
    }

    public String getProjectId() {
        return projectId;
    }

    public void setProjectId(String projectId) {
        this.projectId = projectId;
    }

    public String getModuleId() {
        return moduleId;
    }

    public void setModuleId(String moduleId) {
        this.moduleId = moduleId;
    }

    public String getEctdElementId() {
        return ectdElementId;
    }

    public void setEctdElementId(String ectdElementId) {
        this.ectdElementId = ectdElementId;
    }

    public String getOriginalFilename() {
        return originalFilename;
    }

    public void setOriginalFilename(String originalFilename) {
        this.originalFilename = originalFilename;
    }

    public String getStoredFilename() {
        return storedFilename;
    }

    public void setStoredFilename(String storedFilename) {
        this.storedFilename = storedFilename;
    }

    public String getMimeType() {
        return mimeType;
    }

    public void setMimeType(String mimeType) {
        this.mimeType = mimeType;
    }

    public long getFileSize() {
        return fileSize;
    }

    public void setFileSize(long fileSize) {
        this.fileSize = fileSize;
    }

    public String getGoogleDriveFileId() {
        return googleDriveFileId;
    }

    public void setGoogleDriveFileId(String googleDriveFileId) {
        this.googleDriveFileId = googleDriveFileId;
    }

    public String getGoogleDriveFolderId() {
        return googleDriveFolderId;
    }

    public void setGoogleDriveFolderId(String googleDriveFolderId) {
        this.googleDriveFolderId = googleDriveFolderId;
    }

    public String getUploadedByUserId() {
        return uploadedByUserId;
    }

    public void setUploadedByUserId(String uploadedByUserId) {
        this.uploadedByUserId = uploadedByUserId;
    }

    public String getUploadedByName() {
        return uploadedByName;
    }

    public void setUploadedByName(String uploadedByName) {
        this.uploadedByName = uploadedByName;
    }

    public Instant getUploadedAt() {
        return uploadedAt;
    }

    public void setUploadedAt(Instant uploadedAt) {
        this.uploadedAt = uploadedAt;
    }

    public int getDocumentVersion() {
        return documentVersion;
    }

    public void setDocumentVersion(int documentVersion) {
        this.documentVersion = documentVersion;
    }

    public boolean isCurrentVersion() {
        return isCurrentVersion;
    }

    public void setCurrentVersion(boolean currentVersion) {
        isCurrentVersion = currentVersion;
    }

    public String getPreviousVersionId() {
        return previousVersionId;
    }

    public void setPreviousVersionId(String previousVersionId) {
        this.previousVersionId = previousVersionId;
    }

    public M1DocumentStatus getDocumentStatus() {
        return documentStatus;
    }

    public void setDocumentStatus(M1DocumentStatus documentStatus) {
        this.documentStatus = documentStatus;
    }

    public String getCountryCode() {
        return countryCode;
    }

    public void setCountryCode(String countryCode) {
        this.countryCode = countryCode;
    }

    public String getLanguageCode() {
        return languageCode;
    }

    public void setLanguageCode(String languageCode) {
        this.languageCode = languageCode;
    }

    public String getPidocType() {
        return pidocType;
    }

    public void setPidocType(String pidocType) {
        this.pidocType = pidocType;
    }

    public String getChecksum() {
        return checksum;
    }

    public void setChecksum(String checksum) {
        this.checksum = checksum;
    }

    public String getChecksumType() {
        return checksumType;
    }

    public void setChecksumType(String checksumType) {
        this.checksumType = checksumType;
    }

    public String getSequenceNumber() {
        return sequenceNumber;
    }

    public void setSequenceNumber(String sequenceNumber) {
        this.sequenceNumber = sequenceNumber;
    }

    public String getLeafOperation() {
        return leafOperation;
    }

    public void setLeafOperation(String leafOperation) {
        this.leafOperation = leafOperation;
    }

    public String getLeafTitle() {
        return leafTitle;
    }

    public void setLeafTitle(String leafTitle) {
        this.leafTitle = leafTitle;
    }
}
