package com.senride.dto.booking;

import java.time.LocalDateTime;

/*
 * Une réservation vue par le conducteur :
 * qui a réservé, combien de places, et comment le joindre.
 */
public record PassengerBookingResponse(
        Long id,
        Long passengerId,
        String passengerName,
        String passengerPhone,
        Double passengerRating,
        Integer seatsBooked,
        String status,
        LocalDateTime bookedAt,

        // true si le conducteur a déjà noté ce passager pour ce trajet
        Boolean reviewed,

        String passengerPhotoUrl,
        // Le passager a confirmé (true) ou signalé (false) le conducteur au départ
        Boolean identityConfirmed
) {}
