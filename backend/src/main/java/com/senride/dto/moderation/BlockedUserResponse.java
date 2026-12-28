package com.senride.dto.moderation;

import java.time.LocalDateTime;

public record BlockedUserResponse(
        Long userId,
        String firstName,
        String lastName,
        LocalDateTime blockedAt
) {}
