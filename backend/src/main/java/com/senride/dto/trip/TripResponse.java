package com.senride.dto.trip;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record TripResponse(
        Long id,

        Long driverId,
        String driverName,
        Double driverRating,

        Long vehicleId,
        String vehicleBrand,
        String vehicleModel,

        String departureCity,
        String destinationCity,
        LocalDateTime departureTime,

        BigDecimal price,
        Integer availableSeats,
        String status,
        String description,
        Boolean autoAccept,

        String driverPhotoUrl,
        String vehicleColor,
        LocalDateTime startedAt
) {}