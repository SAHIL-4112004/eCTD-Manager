package com.ectd.management.dto;

import com.ectd.management.domain.AccountStatus;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.util.UUID;

public class BatchDtos {

    public record BatchSummaryResponse(
            UUID batchId,
            int passoutYear,
            long totalStudents,
            long activeStudents,
            long inactiveStudents,
            long suspendedStudents,
            Instant createdAt
    ) {
    }

    public record BulkStatusRequest(
            @NotNull(message = "Target status is required") AccountStatus status,
            String reason
    ) {
    }

    public record BulkStatusResponse(
            int passoutYear,
            AccountStatus newStatus,
            int affectedCount,
            String message
    ) {
    }
}
