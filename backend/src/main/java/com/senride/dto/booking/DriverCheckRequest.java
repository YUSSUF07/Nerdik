package com.senride.dto.booking;

import jakarta.validation.constraints.Size;

public record DriverCheckRequest(
        // true : c'est bien la personne de la photo ; false : ce n'est pas elle
        Boolean confirmed,

        @Size(max = 500)
        String details
) {}
