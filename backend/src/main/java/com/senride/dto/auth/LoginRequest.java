package com.senride.dto.auth;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(

        @NotBlank(message = "Le téléphone est obligatoire")
        String phone,

        @NotBlank(message = "Le mot de passe est obligatoire")
        String password
) {}