package com.senride.service;

import com.senride.entity.*;
import com.senride.repository.*;
import com.senride.photo.PhotoService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/*
 * Suppression du compte depuis l'app (obligatoire sur l'App Store et Google Play).
 *
 * 1. Les trajets à venir du conducteur sont annulés (les passagers sont prévenus).
 * 2. Les réservations en cours du passager sont annulées (le conducteur est prévenu).
 * 3. Les données personnelles sont effacées : nom, téléphone, email, mot de passe,
 *    immatriculations, notifications, codes SMS, blocages.
 * 4. Le compte reste en base sous forme anonyme ("Utilisateur supprimé") pour que
 *    l'historique des autres (trajets passés, avis) reste cohérent.
 * 5. Toutes les sessions sont coupées.
 */
@Service
public class AccountDeletionService {

    private static final Logger log = LoggerFactory.getLogger(AccountDeletionService.class);

    private static final List<TripStatus> UPCOMING = List.of(TripStatus.ACTIVE, TripStatus.FULL);
    private static final List<BookingStatus> ACTIVE = List.of(BookingStatus.PENDING, BookingStatus.CONFIRMED);

    private final UserRepository userRepository;
    private final TripRepository tripRepository;
    private final BookingRepository bookingRepository;
    private final VehicleRepository vehicleRepository;
    private final NotificationRepository notificationRepository;
    private final PasswordResetCodeRepository resetCodeRepository;
    private final UserBlockRepository blockRepository;
    private final TripService tripService;
    private final BookingService bookingService;
    private final PasswordEncoder passwordEncoder;
    private final PhotoService photoService;

    public AccountDeletionService(UserRepository userRepository, TripRepository tripRepository,
                                  BookingRepository bookingRepository, VehicleRepository vehicleRepository,
                                  NotificationRepository notificationRepository,
                                  PasswordResetCodeRepository resetCodeRepository,
                                  UserBlockRepository blockRepository,
                                  TripService tripService, BookingService bookingService,
                                  PasswordEncoder passwordEncoder, PhotoService photoService) {
        this.photoService = photoService;
        this.userRepository = userRepository;
        this.tripRepository = tripRepository;
        this.bookingRepository = bookingRepository;
        this.vehicleRepository = vehicleRepository;
        this.notificationRepository = notificationRepository;
        this.resetCodeRepository = resetCodeRepository;
        this.blockRepository = blockRepository;
        this.tripService = tripService;
        this.bookingService = bookingService;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public void deleteAccount(User current, String password) {

        User user = userRepository.findById(current.getId())
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable"));

        if (user.isDeleted()) return;

        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new RuntimeException("Mot de passe incorrect");
        }

        // Pas pendant un trajet en cours (conducteur ou passager)
        if (tripRepository.existsByDriverIdAndStatus(user.getId(), TripStatus.IN_PROGRESS)
                || bookingRepository.existsByPassengerIdAndStatusAndTripStatus(
                        user.getId(), BookingStatus.CONFIRMED, TripStatus.IN_PROGRESS)) {
            throw new RuntimeException("Termine d'abord ton trajet en cours");
        }

        // 1. Trajets à venir publiés par l'utilisateur
        tripRepository.findByDriverId(user.getId()).stream()
                .filter(t -> UPCOMING.contains(t.getStatus()))
                .forEach(t -> tripService.cancelTrip(t.getId(), user));

        // 2. Réservations en cours
        bookingRepository.findByPassengerId(user.getId()).stream()
                .filter(b -> ACTIVE.contains(b.getStatus()))
                .forEach(b -> bookingService.cancelBooking(b.getId(), user));

        // 3. Effacement des données personnelles
        vehicleRepository.findByUserId(user.getId()).forEach(v -> {
            v.setPlateNumber("SUPPRIME-" + v.getId());
            v.setColor(null);
            vehicleRepository.save(v);
        });
        notificationRepository.deleteByUserId(user.getId());
        photoService.delete(user.getId());
        user.setPhotoVersion(null);
        resetCodeRepository.deleteByUserId(user.getId());
        blockRepository.deleteAllInvolving(user.getId());

        user.setFirstName("Utilisateur");
        user.setLastName("supprimé");
        user.setPhone("supprime-" + user.getId());   // libère le numéro pour une future inscription
        user.setEmail(null);
        user.setExpoPushToken(null);
        user.setPassword(passwordEncoder.encode(UUID.randomUUID().toString()));
        user.setDeleted(true);
        user.setDeletedAt(LocalDateTime.now());

        // 4. Coupe toutes les sessions
        user.revokeSessions();
        userRepository.save(user);

        log.info("Compte {} supprimé à la demande de l'utilisateur", user.getId());
    }
}
