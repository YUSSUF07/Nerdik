package com.senride.controller;

import com.senride.dto.user.ChangePasswordRequest;
import com.senride.dto.user.DeleteAccountRequest;
import com.senride.service.AccountDeletionService;
import com.senride.dto.user.PushTokenRequest;
import com.senride.dto.user.UpdateProfileRequest;
import com.senride.dto.user.UserResponse;
import com.senride.entity.User;
import com.senride.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final AccountDeletionService accountDeletionService;

    public UserController(UserService userService, AccountDeletionService accountDeletionService) {
        this.userService = userService;
        this.accountDeletionService = accountDeletionService;
    }

    // Supprimer définitivement son compte (mot de passe demandé)
    // POST plutôt que DELETE : certains réseaux mobiles suppriment le corps des requêtes DELETE
    @PostMapping("/me/delete")
    public ResponseEntity<Map<String, String>> deleteAccount(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody DeleteAccountRequest request
    ) {
        accountDeletionService.deleteAccount(user, request.password());
        return ResponseEntity.ok(Map.of("message", "Ton compte a été supprimé."));
    }

    // Renvoie un DTO et non l'entité User,
    // pour ne jamais exposer le mot de passe (même chiffré).
    @GetMapping("/me")
    public UserResponse me(
            @AuthenticationPrincipal User user
    ) {
        return userService.toResponse(user);
    }

    // Modifier prénom, nom, email
    @PutMapping("/me")
    public UserResponse updateProfile(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        return userService.updateProfile(user, request);
    }

    // Changer de mot de passe (avec l'ancien)
    @PutMapping("/me/password")
    public ResponseEntity<Map<String, String>> changePassword(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody ChangePasswordRequest request
    ) {
        String token = userService.changePassword(user, request);
        return ResponseEntity.ok(Map.of("message", "Mot de passe modifié", "token", token));
    }

    // Enregistrer (ou effacer avec null) le jeton push du téléphone
    @PutMapping("/me/push-token")
    public ResponseEntity<Void> setPushToken(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody PushTokenRequest request
    ) {
        userService.setPushToken(user, request.token());
        return ResponseEntity.noContent().build();
    }
}
