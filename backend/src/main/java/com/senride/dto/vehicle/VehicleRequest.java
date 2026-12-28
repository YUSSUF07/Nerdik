package com.senride.dto.vehicle;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record VehicleRequest(

        @NotBlank
        String brand,

        @NotBlank
        String model,

        String color,

        @NotBlank
        String plateNumber,

        @NotNull
        @Min(1)
        Integer seats
) {}