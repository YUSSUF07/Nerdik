package com.senride.dto.auth;

import jakarta.validation.constraints.NotBlank;

public record ForgotPasswordRequest(
        @NotBlank(message = "Le téléphone est obligatoire")
        String phone
) {}
