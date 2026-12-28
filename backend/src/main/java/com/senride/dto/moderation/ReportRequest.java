package com.senride.dto.moderation;

import com.senride.entity.ReportReason;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ReportRequest(
        @NotNull(message = "Choisis un motif")
        ReportReason reason,

        @Size(max = 1000, message = "1000 caractères maximum")
        String details,

        Long tripId,

        // Bloquer en même temps que signaler
        Boolean alsoBlock
) {}
