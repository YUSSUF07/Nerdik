package com.senride.dto.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ResetPasswordRequest(
        @NotBlank(message = "Le téléphone est obligatoire")
        String phone,

        @NotBlank(message = "Le code est obligatoire")
        @Pattern(regexp = "^\\d{6}$", message = "Le code contient 6 chiffres")
        String code,

        @NotBlank(message = "Le nouveau mot de passe est obligatoire")
        @Size(min = 8, message = "Le mot de passe doit contenir au moins 8 caractères")
        String newPassword
) {}
