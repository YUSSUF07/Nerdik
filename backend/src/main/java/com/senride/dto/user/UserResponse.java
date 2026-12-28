package com.senride.dto.user;

public record UserResponse(
        Long id,
        String firstName,
        String lastName,
        String phone,
        String email,
        String role,
        Double rating,

        // Photo de profil (adresse relative à /api) et état du compte
        String photoUrl,
        Boolean photoLocked,
        Boolean suspended
) {}