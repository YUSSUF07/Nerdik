package com.senride.controller;

import com.senride.dto.moderation.BlockedUserResponse;
import com.senride.dto.moderation.ReportRequest;
import com.senride.entity.User;
import com.senride.service.ModerationService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class ModerationController {

    private final ModerationService moderationService;

    public ModerationController(ModerationService moderationService) {
        this.moderationService = moderationService;
    }

    // Signaler un utilisateur
    @PostMapping("/{id}/report")
    public ResponseEntity<Map<String, String>> report(
            @AuthenticationPrincipal User user,
            @PathVariable Long id,
            @Valid @RequestBody ReportRequest request
    ) {
        moderationService.report(user, id, request);
        return ResponseEntity.ok(Map.of("message",
                "Merci. Notre équipe va examiner ce signalement."));
    }

    // Bloquer
    @PostMapping("/{id}/block")
    public ResponseEntity<Void> block(@AuthenticationPrincipal User user, @PathVariable Long id) {
        moderationService.block(user, id);
        return ResponseEntity.noContent().build();
    }

    // Débloquer
    @DeleteMapping("/{id}/block")
    public ResponseEntity<Void> unblock(@AuthenticationPrincipal User user, @PathVariable Long id) {
        moderationService.unblock(user, id);
        return ResponseEntity.noContent().build();
    }

    // Mes utilisateurs bloqués
    @GetMapping("/me/blocked")
    public List<BlockedUserResponse> blocked(@AuthenticationPrincipal User user) {
        return moderationService.blockedUsers(user);
    }
}
