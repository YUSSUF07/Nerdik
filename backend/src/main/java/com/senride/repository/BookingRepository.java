package com.senride.repository;

import com.senride.entity.Booking;
import com.senride.entity.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    List<Booking> findByPassengerId(Long passengerId);

    List<Booking> findByTripId(Long tripId);

    boolean existsByTripIdAndPassengerIdAndStatus(
            Long tripId,
            Long passengerId,
            BookingStatus status
    );
    boolean existsByTripIdAndPassengerIdAndStatusIn(
            Long tripId,
            Long passengerId,
            List<BookingStatus> statuses
    );
    List<Booking> findByTripIdAndStatusIn(
            Long tripId,
            List<BookingStatus> statuses
    );

    List<Booking> findByTripIdAndStatus(
            Long tripId,
            BookingStatus status
    );

    boolean existsByPassengerIdAndStatusAndTripStatus(
            Long passengerId,
            com.senride.entity.BookingStatus status,
            com.senride.entity.TripStatus tripStatus
    );
}
