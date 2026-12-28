package com.senride.dto.auth;

public record AuthResponse(
        String token,
        Long userId,
        String firstName,
        String lastName,
        String phone,
        String role
) {}