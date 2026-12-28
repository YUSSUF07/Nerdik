package com.senride.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String firstName;

    @Column(nullable = false)
    private String lastName;

    @Column(nullable = false, unique = true)
    private String phone;

    @Column(unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    private Double rating;

    // Jeton Expo du téléphone pour les notifications push (null = pas de push)
    @Column(length = 255)
    private String expoPushToken;

    // Augmente à chaque changement de mot de passe : les anciennes sessions sont refusées
    private Integer tokenVersion;

    // Compte supprimé par l'utilisateur (données personnelles effacées)
    private Boolean deleted;

    private LocalDateTime deletedAt;

    // Date d'acceptation des conditions d'utilisation
    private LocalDateTime termsAcceptedAt;

    // Photo de profil : date de la dernière photo (null = pas de photo).
    // Sert aussi de version pour que l'app recharge la nouvelle image.
    private Long photoVersion;

    // Suspendu le temps d'une vérification (ex. : un passager dit que
    // ce n'est pas la bonne personne au volant). Ne peut plus publier ni démarrer.
    private Boolean suspended;
    private LocalDateTime suspendedAt;
    private String suspendedReason;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public int currentTokenVersion() {
        return tokenVersion == null ? 0 : tokenVersion;
    }

    public boolean hasPhoto() {
        return photoVersion != null;
    }

    public boolean isSuspended() {
        return Boolean.TRUE.equals(suspended);
    }

    public boolean isDeleted() {
        return Boolean.TRUE.equals(deleted);
    }

    /** Coupe toutes les sessions ouvertes de ce compte. */
    public void revokeSessions() {
        tokenVersion = currentTokenVersion() + 1;
    }

    @PrePersist
    public void prePersist() {
        createdAt = LocalDateTime.now();

        if (rating == null) {
            rating = 0.0;
        }

        if (role == null) {
            role = Role.PASSENGER;
        }
    }
}