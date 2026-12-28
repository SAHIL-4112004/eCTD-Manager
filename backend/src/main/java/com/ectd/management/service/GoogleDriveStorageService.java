package com.ectd.management.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class GoogleDriveStorageService implements DocumentStorageService {

    private static final String TOKEN_URL = "https://oauth2.googleapis.com/token";
    private static final String DRIVE_FILES_URL = "https://www.googleapis.com/drive/v3/files";
    private static final String DRIVE_UPLOAD_URL = "https://www.googleapis.com/upload/drive/v3/files";

    private final Path storageRoot;
    private final String clientId;
    private final String clientSecret;
    private final String refreshToken;
    private final String rootFolderId;
    private final boolean googleDriveConfigured;

    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;

    private String cachedAccessToken;
    private Instant tokenExpiresAt = Instant.EPOCH;

    public GoogleDriveStorageService(
            @Value("${app.storage.drive-root:./storage/google-drive}") String driveRoot,
            @Value("${GOOGLE_DRIVE_CLIENT_ID:}") String clientId,
            @Value("${GOOGLE_DRIVE_CLIENT_SECRET:}") String clientSecret,
            @Value("${GOOGLE_DRIVE_REFRESH_TOKEN:}") String refreshToken,
            @Value("${GOOGLE_DRIVE_ROOT_FOLDER_ID:}") String rootFolderId,
            ObjectMapper objectMapper) throws IOException {
        this.storageRoot = Paths.get(driveRoot).toAbsolutePath().normalize();
        this.clientId = clientId != null ? clientId.trim() : "";
        this.clientSecret = clientSecret != null ? clientSecret.trim() : "";
        this.refreshToken = refreshToken != null ? refreshToken.trim() : "";
        this.rootFolderId = rootFolderId != null ? rootFolderId.trim() : "";
        this.googleDriveConfigured = !this.clientId.isEmpty()
                && !this.clientSecret.isEmpty()
                && !this.refreshToken.isEmpty();
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(20))
                .build();
        this.objectMapper = objectMapper;
        Files.createDirectories(this.storageRoot);
    }

    public boolean isGoogleDriveConfigured() {
        return googleDriveConfigured;
    }

    @Override
    public StoredFileResult upload(List<String> folderHierarchy, String storedFilename, byte[] content, String mimeType) throws IOException {
        if (googleDriveConfigured) {
            return uploadToGoogleDrive(folderHierarchy, storedFilename, content, mimeType);
        }
        return uploadToLocalFallback(folderHierarchy, storedFilename, content);
    }

    @Override
    public byte[] download(String fileId, String folderId) throws IOException {
        if (googleDriveConfigured && fileId != null && !fileId.startsWith("gdrive-")) {
            return downloadFromGoogleDrive(fileId);
        }
        return downloadFromLocalFallback(fileId, folderId);
    }

    @Override
    public void delete(String fileId, String folderId) throws IOException {
        if (googleDriveConfigured && fileId != null && !fileId.startsWith("gdrive-")) {
            deleteFromGoogleDrive(fileId);
            return;
        }
        deleteFromLocalFallback(fileId, folderId);
    }

    @Override
    public void deleteProjectFolder(String projectCode) throws IOException {
        if (projectCode == null || projectCode.isBlank()) {
            return;
        }
        if (googleDriveConfigured) {
            String accessToken = getAccessToken();
            String baseParent = !rootFolderId.isEmpty() ? rootFolderId : "root";
            String projectsFolderId = findFolderId("Projects", baseParent, accessToken);
            if (projectsFolderId != null) {
                String projectFolderId = findFolderId(projectCode.trim(), projectsFolderId, accessToken);
                if (projectFolderId != null) {
                    deleteFromGoogleDrive(projectFolderId);
                }
            }
            return;
        }
        deleteProjectFolderLocalFallback(projectCode.trim());
    }

    // -------------------------------------------------------------------------
    // Google Drive REST API v3 (OAuth2 Refresh Token)
    // -------------------------------------------------------------------------

    private synchronized String getAccessToken() throws IOException {
        if (cachedAccessToken != null && Instant.now().isBefore(tokenExpiresAt.minusSeconds(60))) {
            return cachedAccessToken;
        }

        String formBody = "client_id=" + urlEncode(clientId)
                + "&client_secret=" + urlEncode(clientSecret)
                + "&refresh_token=" + urlEncode(refreshToken)
                + "&grant_type=refresh_token";

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(TOKEN_URL))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .timeout(Duration.ofSeconds(20))
                .POST(HttpRequest.BodyPublishers.ofString(formBody))
                .build();

        HttpResponse<String> response = sendString(request, "Failed to refresh Google OAuth2 access token");
        JsonNode json = objectMapper.readTree(response.body());
        if (response.statusCode() < 200 || response.statusCode() >= 300 || !json.has("access_token")) {
            throw new IOException("Google OAuth2 token error (" + response.statusCode() + "): " + response.body());
        }

        cachedAccessToken = json.get("access_token").asText();
        long expiresIn = json.has("expires_in") ? json.get("expires_in").asLong(3600) : 3600;
        tokenExpiresAt = Instant.now().plusSeconds(expiresIn);
        return cachedAccessToken;
    }

    private StoredFileResult uploadToGoogleDrive(
            List<String> folderHierarchy,
            String storedFilename,
            byte[] content,
            String mimeType) throws IOException {
        String accessToken = getAccessToken();
        String targetFolderId = ensureFolderHierarchy(folderHierarchy, accessToken);

        String boundary = "ectd_drive_" + UUID.randomUUID().toString().replace("-", "");
        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("name", storedFilename);
        metadata.put("parents", List.of(targetFolderId));
        String metadataJson = objectMapper.writeValueAsString(metadata);

        String resolvedMime = (mimeType != null && !mimeType.isBlank()) ? mimeType : "application/octet-stream";

        ByteArrayOutputStream bodyOut = new ByteArrayOutputStream();
        bodyOut.write(("--" + boundary + "\r\n").getBytes(StandardCharsets.UTF_8));
        bodyOut.write("Content-Type: application/json; charset=UTF-8\r\n\r\n".getBytes(StandardCharsets.UTF_8));
        bodyOut.write(metadataJson.getBytes(StandardCharsets.UTF_8));
        bodyOut.write(("\r\n--" + boundary + "\r\n").getBytes(StandardCharsets.UTF_8));
        bodyOut.write(("Content-Type: " + resolvedMime + "\r\n\r\n").getBytes(StandardCharsets.UTF_8));
        bodyOut.write(content);
        bodyOut.write(("\r\n--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(DRIVE_UPLOAD_URL + "?uploadType=multipart&fields=id&supportsAllDrives=true"))
                .header("Authorization", "Bearer " + accessToken)
                .header("Content-Type", "multipart/related; boundary=" + boundary)
                .timeout(Duration.ofSeconds(60))
                .POST(HttpRequest.BodyPublishers.ofByteArray(bodyOut.toByteArray()))
                .build();

        HttpResponse<String> response = sendString(request, "Failed to upload file to Google Drive");
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IOException("Google Drive upload failed (" + response.statusCode() + "): " + response.body());
        }

        JsonNode json = objectMapper.readTree(response.body());
        String driveFileId = json.path("id").asText();
        if (driveFileId == null || driveFileId.isBlank()) {
            throw new IOException("Google Drive did not return a file ID");
        }

        return new StoredFileResult(driveFileId, targetFolderId);
    }

    private String ensureFolderHierarchy(List<String> folderHierarchy, String accessToken) throws IOException {
        String currentParent = !rootFolderId.isEmpty() ? rootFolderId : "root";
        for (String segment : folderHierarchy) {
            if (segment == null || segment.isBlank()) {
                continue;
            }
            String cleanName = segment.trim();
            currentParent = findOrCreateFolder(cleanName, currentParent, accessToken);
        }
        return currentParent;
    }

    private String findFolderId(String folderName, String parentId, String accessToken) throws IOException {
        String escapedName = folderName.replace("\\", "\\\\").replace("'", "\\'");
        String query = "mimeType='application/vnd.google-apps.folder' and trashed=false and name='"
                + escapedName + "' and '" + parentId + "' in parents";

        String searchUrl = DRIVE_FILES_URL
                + "?q=" + urlEncode(query)
                + "&fields=files(id,name)&pageSize=1&supportsAllDrives=true&includeItemsFromAllDrives=true";

        HttpRequest searchReq = HttpRequest.newBuilder()
                .uri(URI.create(searchUrl))
                .header("Authorization", "Bearer " + accessToken)
                .timeout(Duration.ofSeconds(20))
                .GET()
                .build();

        HttpResponse<String> searchResp = sendString(searchReq, "Failed to search folder in Google Drive");
        if (searchResp.statusCode() >= 200 && searchResp.statusCode() < 300) {
            JsonNode files = objectMapper.readTree(searchResp.body()).path("files");
            if (files.isArray() && !files.isEmpty()) {
                return files.get(0).path("id").asText();
            }
            return null;
        }
        throw new IOException("Google Drive folder search failed (" + searchResp.statusCode() + "): " + searchResp.body());
    }

    private String findOrCreateFolder(String folderName, String parentId, String accessToken) throws IOException {
        String existingId = findFolderId(folderName, parentId, accessToken);
        if (existingId != null) {
            return existingId;
        }

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("name", folderName);
        body.put("mimeType", "application/vnd.google-apps.folder");
        body.put("parents", List.of(parentId));
        String jsonBody = objectMapper.writeValueAsString(body);

        HttpRequest createReq = HttpRequest.newBuilder()
                .uri(URI.create(DRIVE_FILES_URL + "?fields=id&supportsAllDrives=true"))
                .header("Authorization", "Bearer " + accessToken)
                .header("Content-Type", "application/json; charset=UTF-8")
                .timeout(Duration.ofSeconds(20))
                .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                .build();

        HttpResponse<String> createResp = sendString(createReq, "Failed to create folder in Google Drive");
        if (createResp.statusCode() < 200 || createResp.statusCode() >= 300) {
            throw new IOException("Google Drive folder creation failed (" + createResp.statusCode() + "): " + createResp.body());
        }
        return objectMapper.readTree(createResp.body()).path("id").asText();
    }

    private byte[] downloadFromGoogleDrive(String fileId) throws IOException {
        String accessToken = getAccessToken();
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(DRIVE_FILES_URL + "/" + urlEncode(fileId) + "?alt=media&supportsAllDrives=true"))
                .header("Authorization", "Bearer " + accessToken)
                .timeout(Duration.ofSeconds(60))
                .GET()
                .build();

        try {
            HttpResponse<byte[]> response = httpClient.send(request, HttpResponse.BodyHandlers.ofByteArray());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IOException("Google Drive download failed (" + response.statusCode() + ")");
            }
            return response.body();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IOException("Google Drive download interrupted", e);
        }
    }

    private void deleteFromGoogleDrive(String fileId) throws IOException {
        String accessToken = getAccessToken();
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(DRIVE_FILES_URL + "/" + urlEncode(fileId) + "?supportsAllDrives=true"))
                .header("Authorization", "Bearer " + accessToken)
                .timeout(Duration.ofSeconds(20))
                .DELETE()
                .build();

        HttpResponse<String> response = sendString(request, "Failed to delete file from Google Drive");
        if (response.statusCode() >= 400 && response.statusCode() != 404) {
            throw new IOException("Google Drive delete failed (" + response.statusCode() + "): " + response.body());
        }
    }

    private HttpResponse<String> sendString(HttpRequest request, String errorContext) throws IOException {
        try {
            return httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IOException(errorContext, e);
        }
    }

    private static String urlEncode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    // -------------------------------------------------------------------------
    // Local Filesystem Fallback (used when Google Drive OAuth2 is not set)
    // -------------------------------------------------------------------------

    private StoredFileResult uploadToLocalFallback(List<String> folderHierarchy, String storedFilename, byte[] content) throws IOException {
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

    private byte[] downloadFromLocalFallback(String fileId, String folderId) throws IOException {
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

    private void deleteFromLocalFallback(String fileId, String folderId) throws IOException {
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

    private void deleteProjectFolderLocalFallback(String projectCode) throws IOException {
        String safeCode = projectCode.replaceAll("[^a-zA-Z0-9._-]", "_");
        Path projectFolder = storageRoot.resolve("Projects").resolve(safeCode).normalize();
        if (!projectFolder.startsWith(storageRoot) || !Files.exists(projectFolder)) {
            return;
        }
        try (var walk = Files.walk(projectFolder)) {
            walk.sorted(java.util.Comparator.reverseOrder())
                    .forEach(p -> {
                        try {
                            Files.deleteIfExists(p);
                        } catch (IOException ignored) {
                        }
                    });
        }
    }
}
