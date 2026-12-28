package com.senride.controller;

import com.senride.dto.auth.AuthResponse;
import com.senride.dto.auth.ForgotPasswordRequest;
import com.senride.dto.auth.ResetPasswordRequest;
import com.senride.service.PasswordResetService;
import java.util.Map;
import com.senride.dto.auth.LoginRequest;
import com.senride.dto.auth.RegisterRequest;
import com.senride.service.AuthService;
import com.senride.security.ClientIp;
import com.senride.security.LoginAttemptService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final PasswordResetService passwordResetService;
    private final LoginAttemptService attempts;

    public AuthController(AuthService authService, PasswordResetService passwordResetService,
                          LoginAttemptService attempts) {
        this.authService = authService;
        this.attempts = attempts;
        this.passwordResetService = passwordResetService;
    }

    // Mot de passe oublié : envoie un code par SMS
    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, String>> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request,
            HttpServletRequest http
    ) {
        // 5 demandes de code par 15 minutes et par IP (chaque SMS coûte de l'argent)
        String key = "forgot:" + ClientIp.of(http);
        attempts.check(key, 5);
        attempts.recordFailure(key);
        passwordResetService.requestCode(request.phone());
        return ResponseEntity.ok(Map.of(
                "message",
                "Si ce numéro est inscrit, tu vas recevoir un code par SMS."
        ));
    }

    // Vérifie le code et change le mot de passe
    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request
    ) {
        passwordResetService.resetPassword(request.phone(), request.code(), request.newPassword());
        return ResponseEntity.ok(Map.of(
                "message",
                "Mot de passe modifié. Tu peux te connecter."
        ));
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @Valid @RequestBody RegisterRequest request
    ) {

        AuthResponse response = authService.register(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest http
    ) {

        AuthResponse response = authService.login(request, ClientIp.of(http));

        return ResponseEntity.ok(response);
    }
}