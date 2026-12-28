package com.senride.repository;

import com.senride.entity.Trip;
import com.senride.entity.TripStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface TripRepository extends JpaRepository<Trip, Long> {

    List<Trip> findByDriverId(Long driverId);

    // La photo est verrouillée dès que le conducteur a démarré un trajet
    boolean existsByDriverIdAndStartedAtIsNotNull(Long driverId);

    boolean existsByDriverIdAndStatus(Long driverId, com.senride.entity.TripStatus status);

    /*
     * Charge le trajet en le verrouillant jusqu'à la fin de la transaction.
     * Deux réservations simultanées passent donc l'une après l'autre :
     * impossible de vendre la même place deux fois.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Trip t where t.id = :id")
    Optional<Trip> findByIdForUpdate(@Param("id") Long id);

    List<Trip> findByDepartureCityIgnoreCaseAndDestinationCityIgnoreCaseAndDepartureTimeAfterAndStatus(
            String departureCity,
            String destinationCity,
            LocalDateTime departureTime,
            TripStatus status
    );
}