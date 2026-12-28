package com.senride.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "bookings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Booking {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "trip_id", nullable = false)
    private Trip trip;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "passenger_id", nullable = false)
    private User passenger;

    @Column(nullable = false)
    private Integer seatsBooked;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BookingStatus status;

    private LocalDateTime bookedAt;

    // Réponse du passager au départ : « C'est bien lui au volant ? »
    // null = pas encore répondu, true = oui, false = non (signalé)
    private Boolean identityConfirmed;
    private LocalDateTime identityAnsweredAt;

    @PrePersist
    public void prePersist() {
        bookedAt = LocalDateTime.now();

        if (status == null) {
            status = BookingStatus.PENDING;
        }
    }
}