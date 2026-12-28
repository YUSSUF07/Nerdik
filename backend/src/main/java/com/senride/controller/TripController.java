package com.senride.controller;

import com.senride.dto.trip.TripRequest;
import com.senride.dto.trip.TripResponse;
import com.senride.dto.trip.TripUpdateRequest;
import com.senride.entity.User;
import com.senride.dto.booking.PassengerBookingResponse;
import com.senride.service.BookingService;
import com.senride.service.TripService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/trips")
public class TripController {

    private final TripService tripService;
    private final BookingService bookingService;

    public TripController(TripService tripService, BookingService bookingService) {
        this.tripService = tripService;
        this.bookingService = bookingService;
    }

    // Passagers d'un trajet (réservé au conducteur)
    @GetMapping("/{id}/bookings")
    public ResponseEntity<List<PassengerBookingResponse>> getTripBookings(
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(
                bookingService.getTripBookings(id, user)
        );
    }

    // Publier un trajet
    @PostMapping
    public ResponseEntity<TripResponse> createTrip(
            @Valid @RequestBody TripRequest request,
            @AuthenticationPrincipal User user
    ) {

        TripResponse response =
                tripService.createTrip(request, user);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // Mes trajets publiés
    @GetMapping("/me")
    public ResponseEntity<List<TripResponse>> getMyTrips(
            @AuthenticationPrincipal User user
    ) {

        return ResponseEntity.ok(
                tripService.getMyTrips(user)
        );
    }

    // Rechercher des trajets
    @GetMapping
    public ResponseEntity<List<TripResponse>> searchTrips(
            @RequestParam String departure,
            @RequestParam String destination,
            @AuthenticationPrincipal User user
    ) {

        return ResponseEntity.ok(
                tripService.searchTrips(
                        departure,
                        destination,
                        user
                )
        );
    }

    // Détails d'un trajet
    @GetMapping("/{id}")
    public ResponseEntity<TripResponse> getTrip(
            @PathVariable Long id
    ) {

        return ResponseEntity.ok(
                tripService.getTripById(id)
        );
    }
    // Démarrer le trajet au moment de partir
    @PatchMapping("/{id}/start")
    public ResponseEntity<TripResponse> startTrip(
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(tripService.startTrip(id, user));
    }

    @PatchMapping("/{id}/complete")
    public ResponseEntity<TripResponse> completeTrip(
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {

        return ResponseEntity.ok(
                tripService.completeTrip(id, user)
        );
    }

    // Modifier un trajet (conducteur)
    @PutMapping("/{id}")
    public ResponseEntity<TripResponse> updateTrip(
            @PathVariable Long id,
            @Valid @RequestBody TripUpdateRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(
                tripService.updateTrip(id, request, user)
        );
    }

    // Annuler un trajet (conducteur) : les passagers sont prévenus
    @PatchMapping("/{id}/cancel")
    public ResponseEntity<TripResponse> cancelTrip(
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(
                tripService.cancelTrip(id, user)
        );
    }
}
