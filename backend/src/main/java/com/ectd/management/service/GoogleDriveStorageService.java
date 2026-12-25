package com.ectd.management.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;

@Service
public class GoogleDriveStorageService implements DocumentStorageService {

    private final Path storageRoot;
    private final boolean googleDriveConfigured;

    public GoogleDriveStorageService(
            @Value("${app.storage.drive-root:./storage/google-drive}") String driveRoot,
            @Value("${GOOGLE_DRIVE_CREDENTIALS_PATH:}") String driveCredentialsPath) throws IOException {
        this.storageRoot = Paths.get(driveRoot).toAbsolutePath().normalize();
        this.googleDriveConfigured = driveCredentialsPath != null && !driveCredentialsPath.isBlank()
                && Files.exists(Paths.get(driveCredentialsPath));
        Files.createDirectories(this.storageRoot);
    }

    public boolean isGoogleDriveConfigured() {
        return googleDriveConfigured;
    }

    @Override
    public StoredFileResult upload(List<String> folderHierarchy, String storedFilename, byte[] content, String mimeType) throws IOException {
        Path current = storageRoot;
        for (String segment : folderHierarchy) {
            String safeSegment = segment.replaceAll("[^a-zA-Z0-9._-]", "_");
            current = current.resolve(safeSegment);
            Files.createDirectories(current);
        }

        String fileId = "gdrive-" + UUID.randomUUID();
        String folderId = storageRoot.relativize(current).toString().replace("\\", "/");
        Path target = current.resolve(fileId + "__" + storedFilename);
        Files.write(target, content);

        return new StoredFileResult(fileId, folderId);
    }

    @Override
    public byte[] download(String fileId, String folderId) throws IOException {
        Path folder = storageRoot.resolve(folderId).normalize();
        if (!folder.startsWith(storageRoot) || !Files.exists(folder)) {
            throw new IOException("Folder not found in storage");
        }
        try (var stream = Files.list(folder)) {
            Path match = stream
                    .filter(p -> p.getFileName().toString().startsWith(fileId + "__"))
                    .findFirst()
                    .orElseThrow(() -> new IOException("File not found in storage"));
            return Files.readAllBytes(match);
        }
    }

    @Override
    public void delete(String fileId, String folderId) throws IOException {
        Path folder = storageRoot.resolve(folderId).normalize();
        if (!folder.startsWith(storageRoot) || !Files.exists(folder)) {
            return;
        }
        try (var stream = Files.list(folder)) {
            stream.filter(p -> p.getFileName().toString().startsWith(fileId + "__"))
                    .forEach(p -> {
                        try {
                            Files.deleteIfExists(p);
                        } catch (IOException ignored) {
                        }
                    });
        }
    }
}
