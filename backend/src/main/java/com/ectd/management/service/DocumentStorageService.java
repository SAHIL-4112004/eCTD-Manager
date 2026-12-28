package com.ectd.management.service;

import java.io.IOException;
import java.util.List;

public interface DocumentStorageService {

    record StoredFileResult(String fileId, String folderId) {
    }

    StoredFileResult upload(List<String> folderHierarchy, String storedFilename, byte[] content, String mimeType) throws IOException;

    byte[] download(String fileId, String folderId) throws IOException;

    void delete(String fileId, String folderId) throws IOException;

    void deleteProjectFolder(String projectCode) throws IOException;
}
