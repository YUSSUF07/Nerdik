package com.senride.dto.user;

import jakarta.validation.constraints.NotBlank;

public record DeleteAccountRequest(
        @NotBlank(message = "Entre ton mot de passe pour confirmer")
        String password
) {}
