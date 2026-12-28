package com.senride.dto.trip;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record TripRequest(

        @NotNull
        Long vehicleId,

        @NotBlank
        String departureCity,

        @NotBlank
        String destinationCity,

        @NotNull
        @Future
        LocalDateTime departureTime,

        @NotNull
        @DecimalMin("0.0")
        BigDecimal price,

        @NotNull
        @Min(1)
        Integer availableSeats,

        String description,

        // Facultatif : false = le conducteur valide chaque réservation
        Boolean autoAccept
) {}