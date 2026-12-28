package com.senride.dto.review;

import java.time.LocalDateTime;

public record ReviewResponse(
        Long id,
        Long tripId,
        Long reviewerId,
        String reviewerName,
        Long reviewedUserId,
        String reviewedUserName,
        Integer rating,
        String comment,
        LocalDateTime createdAt
) {}