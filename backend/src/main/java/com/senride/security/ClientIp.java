package com.senride.security;

import jakarta.servlet.http.HttpServletRequest;

/** Adresse IP réelle du client (derrière Railway / Render, elle est dans X-Forwarded-For). */
public final class ClientIp {

    private ClientIp() {}

    public static String of(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
