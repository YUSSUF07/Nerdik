package com.senride.service;

import com.senride.dto.notification.NotificationResponse;
import com.senride.entity.Notification;
import com.senride.entity.User;
import com.senride.push.ExpoPushService;
import com.senride.repository.NotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final ExpoPushService pushService;

    public NotificationService(
            NotificationRepository notificationRepository,
            ExpoPushService pushService
    ) {
        this.notificationRepository = notificationRepository;
        this.pushService = pushService;
    }

    /*
     * Cette méthode sera utilisée par les autres services :
     * BookingService, TripService, etc.
     */
    public void createNotification(
            User user,
            String title,
            String message
    ) {
        createNotificationForTrip(null, user, title, message);
    }

    /* Notification liée à un trajet : cliquable dans l'app */
    public void createNotificationForTrip(
            Long tripId,
            User user,
            String title,
            String message
    ) {

        Notification notification = Notification.builder()
                .user(user)
                .title(title)
                .message(message)
                .isRead(false)
                .tripId(tripId)
                .build();

        notificationRepository.save(notification);

        // Faire sonner le téléphone (notification push)
        String token = user.getExpoPushToken();
        if (token == null) {
            return;
        }

        Runnable push = () -> pushService.send(token, title, message, tripId);

        // On envoie seulement si l'action est bien enregistrée en base
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(
                    new TransactionSynchronization() {
                        @Override
                        public void afterCommit() {
                            push.run();
                        }
                    }
            );
        } else {
            push.run();
        }
    }

    /*
     * Récupérer toutes les notifications
     * de l'utilisateur connecté.
     */
    public List<NotificationResponse> getMyNotifications(
            User user
    ) {

        return notificationRepository
                .findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    /*
     * Marquer une notification comme lue.
     */
    @Transactional
    public NotificationResponse markAsRead(
            Long notificationId,
            User user
    ) {

        Notification notification =
                notificationRepository
                        .findByIdAndUserId(
                                notificationId,
                                user.getId()
                        )
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Notification introuvable"
                                )
                        );

        notification.setIsRead(true);

        Notification savedNotification =
                notificationRepository.save(notification);

        return toResponse(savedNotification);
    }

    /*
     * Marquer toutes les notifications comme lues.
     */
    @Transactional
    public void markAllAsRead(User user) {
        List<Notification> unread =
                notificationRepository.findByUserIdAndIsReadFalse(user.getId());
        unread.forEach(n -> n.setIsRead(true));
        notificationRepository.saveAll(unread);
    }

    public long countUnread(User user) {
        return notificationRepository.countByUserIdAndIsReadFalse(user.getId());
    }

    private NotificationResponse toResponse(
            Notification notification
    ) {

        return new NotificationResponse(
                notification.getId(),
                notification.getTitle(),
                notification.getMessage(),
                notification.getIsRead(),
                notification.getCreatedAt(),
                notification.getTripId()
        );
    }
}