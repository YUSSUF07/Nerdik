package com.senride.controller;

import com.senride.dto.notification.NotificationResponse;
import com.senride.entity.User;
import com.senride.service.NotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(
            NotificationService notificationService
    ) {
        this.notificationService = notificationService;
    }

    @GetMapping("/me")
    public ResponseEntity<List<NotificationResponse>>
    getMyNotifications(
            @AuthenticationPrincipal User user
    ) {

        return ResponseEntity.ok(
                notificationService.getMyNotifications(user)
        );
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<NotificationResponse> markAsRead(
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {

        return ResponseEntity.ok(
                notificationService.markAsRead(id, user)
        );
    }

    @PatchMapping("/read-all")
    public ResponseEntity<Void> markAllAsRead(
            @AuthenticationPrincipal User user
    ) {
        notificationService.markAllAsRead(user);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/unread-count")
    public ResponseEntity<java.util.Map<String, Long>> unreadCount(
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(
                java.util.Map.of("count", notificationService.countUnread(user))
        );
    }
}
