package com.senride.dto.booking;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record BookingResponse(
        Long id,
        Long tripId,

        String departureCity,
        String destinationCity,
        LocalDateTime departureTime,

        Integer seatsBooked,
        BigDecimal totalPrice,
        String status,

        LocalDateTime bookedAt,

        // Contact du conducteur : visible uniquement par le passager qui a réservé
        Long driverId,
        String driverName,
        String driverPhone,

        // true si le passager a déjà noté le conducteur pour ce trajet
        Boolean reviewed,

        // Pour reconnaître le conducteur et la voiture au moment de monter
        String tripStatus,
        String driverPhotoUrl,
        String vehicleBrand,
        String vehicleModel,
        String vehicleColor,
        String vehiclePlate,     // seulement une fois la place confirmée

        // Réponse à « C'est bien lui au volant ? » (null = pas encore répondu)
        Boolean identityConfirmed
) {}
