package com.senride.dto.user;

import jakarta.validation.constraints.Size;

/* token = null pour désactiver les notifications (déconnexion) */
public record PushTokenRequest(
        @Size(max = 255)
        String token
) {}
