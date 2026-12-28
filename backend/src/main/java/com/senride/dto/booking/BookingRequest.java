package com.senride.dto.booking;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record BookingRequest(

        @NotNull
        Long tripId,

        @NotNull
        @Min(1)
        Integer seatsBooked
) {}