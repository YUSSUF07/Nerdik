package com.senride.dto.vehicle;

public record VehicleResponse(
        Long id,
        String brand,
        String model,
        String color,
        String plateNumber,
        Integer seats
) {}