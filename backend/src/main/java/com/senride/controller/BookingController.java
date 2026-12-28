package com.senride.controller;

import com.senride.dto.booking.BookingRequest;
import com.senride.dto.booking.BookingResponse;
import com.senride.dto.booking.DriverCheckRequest;
import com.senride.entity.User;
import com.senride.service.BookingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(
            BookingService bookingService
    ) {
        this.bookingService = bookingService;
    }

    @PostMapping
    public ResponseEntity<BookingResponse> createBooking(
            @Valid @RequestBody BookingRequest request,
            @AuthenticationPrincipal User user
    ) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(
                        bookingService.createBooking(
                                request,
                                user
                        )
                );
    }

    @GetMapping("/me")
    public ResponseEntity<List<BookingResponse>> getMyBookings(
            @AuthenticationPrincipal User user
    ) {

        return ResponseEntity.ok(
                bookingService.getMyBookings(user)
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<BookingResponse> cancelBooking(
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {

        return ResponseEntity.ok(
                bookingService.cancelBooking(id, user)
        );
    }

    // Le conducteur accepte une demande de réservation
    // Au départ : « C'est bien lui au volant ? »
    @PostMapping("/{id}/driver-check")
    public ResponseEntity<BookingResponse> driverCheck(
            @PathVariable Long id,
            @AuthenticationPrincipal User user,
            @RequestBody DriverCheckRequest request
    ) {
        return ResponseEntity.ok(bookingService.answerDriverCheck(
                id, user, Boolean.TRUE.equals(request.confirmed()), request.details()));
    }

    @PatchMapping("/{id}/accept")
    public ResponseEntity<BookingResponse> acceptBooking(
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(bookingService.acceptBooking(id, user));
    }

    // Le conducteur refuse une demande : les places sont libérées
    @PatchMapping("/{id}/reject")
    public ResponseEntity<BookingResponse> rejectBooking(
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(bookingService.rejectBooking(id, user));
    }
}
