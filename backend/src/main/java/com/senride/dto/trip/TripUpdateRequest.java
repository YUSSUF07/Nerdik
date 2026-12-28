package com.senride.dto.trip;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/*
 * Modification d'un trajet par le conducteur.
 * Les villes et le véhicule ne changent pas (sinon, annuler et republier).
 */
public record TripUpdateRequest(
        @NotNull(message = "La date de départ est obligatoire")
        @Future(message = "Le départ doit être dans le futur")
        LocalDateTime departureTime,

        @NotNull(message = "Le prix est obligatoire")
        @DecimalMin(value = "0.0", message = "Prix invalide")
        BigDecimal price,

        String description,

        Boolean autoAccept
) {}
