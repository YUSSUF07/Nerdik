package com.senride.service;

import com.senride.dto.trip.TripRequest;
import com.senride.dto.trip.TripResponse;
import com.senride.dto.trip.TripUpdateRequest;
import com.senride.entity.*;
import com.senride.repository.BookingRepository;
import com.senride.repository.TripRepository;
import com.senride.repository.UserRepository;
import com.senride.repository.VehicleRepository;
import com.senride.photo.Photos;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

@Service
public class TripService {

    // On peut démarrer un trajet jusqu'à 2 h avant l'heure prévue
    private static final int START_BEFORE_HOURS = 2;

    private static final DateTimeFormatter DATE_FR =
            DateTimeFormatter.ofPattern("dd/MM 'à' HH:mm", Locale.FRENCH);

    // Réservations qui occupent une place
    private static final List<BookingStatus> ACTIVE_BOOKINGS =
            List.of(BookingStatus.CONFIRMED, BookingStatus.PENDING);

    private final TripRepository tripRepository;
    private final VehicleRepository vehicleRepository;
    private final BookingRepository bookingRepository;
    private final NotificationService notificationService;
    private final UserRepository userRepository;
    private final ModerationService moderationService;

    public TripService(
            TripRepository tripRepository,
            VehicleRepository vehicleRepository,
            BookingRepository bookingRepository,
            NotificationService notificationService,
            UserRepository userRepository,
            ModerationService moderationService
    ) {
        this.moderationService = moderationService;
        this.userRepository = userRepository;
        this.tripRepository = tripRepository;
        this.vehicleRepository = vehicleRepository;
        this.bookingRepository = bookingRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public TripResponse createTrip(
            TripRequest request,
            User user
    ) {

        checkCanDrive(user);

        if (request.departureCity().trim().equalsIgnoreCase(request.destinationCity().trim())) {
            throw new RuntimeException(
                    "La destination doit être différente du départ"
            );
        }

        // Vérifier que le véhicule appartient
        // réellement à l'utilisateur connecté
        Vehicle vehicle = vehicleRepository
                .findByIdAndUserId(
                        request.vehicleId(),
                        user.getId()
                )
                .orElseThrow(() ->
                        new RuntimeException(
                                "Véhicule introuvable ou non autorisé"
                        )
                );

        // Vérifier que le nombre de places proposées
        // ne dépasse pas la capacité du véhicule
        if (request.availableSeats() > vehicle.getSeats()) {
            throw new RuntimeException(
                    "Le nombre de places disponibles dépasse la capacité du véhicule"
            );
        }

        Trip trip = Trip.builder()
                .driver(user)
                .vehicle(vehicle)
                .departureCity(request.departureCity().trim())
                .destinationCity(request.destinationCity().trim())
                .departureTime(request.departureTime())
                .price(request.price())
                .availableSeats(request.availableSeats())
                .status(TripStatus.ACTIVE)
                .description(request.description())
                .autoAccept(request.autoAccept() == null || request.autoAccept())
                .build();

        Trip savedTrip = tripRepository.save(trip);

        // Publier un trajet fait de l'utilisateur un conducteur
        if (user.getRole() == Role.PASSENGER) {
            user.setRole(Role.DRIVER);
            userRepository.save(user);
        }

        return toResponse(savedTrip);
    }

    @Transactional(readOnly = true)
    public List<TripResponse> getMyTrips(User user) {

        return tripRepository
                .findByDriverId(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TripResponse> searchTrips(
            String departureCity,
            String destinationCity,
            User user
    ) {

        // On cache les trajets des personnes bloquées (dans les deux sens)
        var hidden = user == null ? java.util.Set.<Long>of() : moderationService.hiddenFor(user.getId());

        return tripRepository
                .findByDepartureCityIgnoreCaseAndDestinationCityIgnoreCaseAndDepartureTimeAfterAndStatus(
                        departureCity.trim(),
                        destinationCity.trim(),
                        LocalDateTime.now(),
                        TripStatus.ACTIVE
                )
                .stream()
                .filter(t -> !hidden.contains(t.getDriver().getId())
                        && !t.getDriver().isDeleted()
                        && !t.getDriver().isSuspended())
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public TripResponse getTripById(Long id) {

        Trip trip = tripRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Trajet introuvable"
                        )
                );

        return toResponse(trip);
    }

    /*
     * Modifier l'heure, le prix, la description ou le mode de validation.
     * Les passagers sont prévenus si l'heure ou le prix change.
     */
    @Transactional
    public TripResponse updateTrip(Long tripId, TripUpdateRequest request, User user) {

        Trip trip = loadOwnTrip(tripId, user, "modifier");

        if (trip.getStatus() == TripStatus.COMPLETED || trip.getStatus() == TripStatus.CANCELLED) {
            throw new RuntimeException("Ce trajet ne peut plus être modifié");
        }
        if (trip.getStatus() == TripStatus.IN_PROGRESS) {
            throw new RuntimeException("Le trajet a déjà commencé");
        }

        boolean timeChanged = !trip.getDepartureTime().equals(request.departureTime());
        boolean priceChanged = trip.getPrice().compareTo(request.price()) != 0;

        trip.setDepartureTime(request.departureTime());
        trip.setPrice(request.price());
        trip.setDescription(request.description());
        if (request.autoAccept() != null) {
            trip.setAutoAccept(request.autoAccept());
        }

        Trip saved = tripRepository.save(trip);

        if (timeChanged || priceChanged) {
            String what = timeChanged && priceChanged ? "l'heure et le prix"
                    : timeChanged ? "l'heure de départ" : "le prix";
            bookingRepository.findByTripIdAndStatusIn(trip.getId(), ACTIVE_BOOKINGS)
                    .forEach(b -> notificationService.createNotificationForTrip(
                trip.getId(),
                            b.getPassenger(),
                            "Trajet modifié",
                            "Le conducteur a changé " + what + " de ton trajet "
                                    + trip.getDepartureCity() + " → " + trip.getDestinationCity()
                                    + ". Nouveau départ : " + trip.getDepartureTime().format(DATE_FR)
                                    + ", " + trip.getPrice().stripTrailingZeros().toPlainString() + " FCFA / place."
                    ));
        }

        return toResponse(saved);
    }

    /*
     * Annuler un trajet : toutes les réservations sont annulées
     * et chaque passager est prévenu.
     */
    @Transactional
    public TripResponse cancelTrip(Long tripId, User user) {

        Trip trip = loadOwnTrip(tripId, user, "annuler");

        if (trip.getStatus() == TripStatus.COMPLETED) {
            throw new RuntimeException("Un trajet terminé ne peut pas être annulé");
        }
        if (trip.getStatus() == TripStatus.CANCELLED) {
            throw new RuntimeException("Ce trajet est déjà annulé");
        }
        if (trip.getStatus() == TripStatus.IN_PROGRESS) {
            throw new RuntimeException("Le trajet a déjà commencé : termine-le à l'arrivée");
        }

        trip.setStatus(TripStatus.CANCELLED);

        List<Booking> bookings =
                bookingRepository.findByTripIdAndStatusIn(trip.getId(), ACTIVE_BOOKINGS);

        bookings.forEach(b -> {
            b.setStatus(BookingStatus.CANCELLED);
            notificationService.createNotificationForTrip(
                trip.getId(),
                    b.getPassenger(),
                    "Trajet annulé",
                    "Le conducteur a annulé le trajet " + trip.getDepartureCity() + " → "
                            + trip.getDestinationCity() + " du "
                            + trip.getDepartureTime().format(DATE_FR)
                            + ". Ta réservation est annulée : cherche un autre trajet dans l'app."
            );
        });

        bookingRepository.saveAll(bookings);

        return toResponse(tripRepository.save(trip));
    }

    @Transactional
    public TripResponse completeTrip(Long tripId, User user) {

        Trip trip = loadOwnTrip(tripId, user, "terminer");

        if (trip.getStatus() == TripStatus.COMPLETED) {
            throw new RuntimeException(
                    "Ce trajet est déjà terminé"
            );
        }

        if (trip.getStatus() == TripStatus.CANCELLED) {
            throw new RuntimeException(
                    "Un trajet annulé ne peut pas être terminé"
            );
        }

        List<Booking> bookings =
                bookingRepository.findByTripIdAndStatusIn(trip.getId(), ACTIVE_BOOKINGS);

        // Avec des passagers, il faut d'abord démarrer le trajet :
        // c'est à ce moment qu'ils vérifient qui est au volant.
        boolean hasPassengers = bookings.stream()
                .anyMatch(b -> b.getStatus() == BookingStatus.CONFIRMED);
        if (hasPassengers && trip.getStartedAt() == null) {
            throw new RuntimeException(
                    "Appuie d'abord sur « Démarrer le trajet » au moment de partir");
        }

        // Terminer le trajet
        trip.setStatus(TripStatus.COMPLETED);

        bookings.forEach(booking -> {
            if (booking.getStatus() == BookingStatus.PENDING) {
                // Demande jamais validée : elle tombe
                booking.setStatus(BookingStatus.CANCELLED);
            } else {
                booking.setStatus(BookingStatus.COMPLETED);
                // Inviter le passager à laisser un avis
                notificationService.createNotificationForTrip(
                trip.getId(),
                        booking.getPassenger(),
                        "Trajet terminé",
                        "Ton trajet " + trip.getDepartureCity() + " → "
                                + trip.getDestinationCity()
                                + " est terminé. Pense à noter ton conducteur !"
                );
            }
        });

        bookingRepository.saveAll(bookings);

        Trip savedTrip = tripRepository.save(trip);

        return toResponse(savedTrip);
    }

    /*
     * Démarrer le trajet au moment de partir.
     * Chaque passager reçoit une notification : « C'est bien X au volant ? »
     */
    @Transactional
    public TripResponse startTrip(Long tripId, User user) {

        Trip trip = loadOwnTrip(tripId, user, "démarrer");
        User driver = trip.getDriver();

        checkCanDrive(driver);

        if (trip.getStatus() == TripStatus.IN_PROGRESS) {
            throw new RuntimeException("Ce trajet est déjà en cours");
        }
        if (trip.getStatus() != TripStatus.ACTIVE && trip.getStatus() != TripStatus.FULL) {
            throw new RuntimeException("Ce trajet ne peut pas être démarré");
        }

        // De 2 h avant l'heure prévue à 12 h après
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime opens = trip.getDepartureTime().minusHours(START_BEFORE_HOURS);
        if (now.isBefore(opens)) {
            throw new RuntimeException("Tu pourras démarrer ce trajet à partir du "
                    + opens.format(DATE_FR) + " (" + START_BEFORE_HOURS + " h avant le départ)");
        }
        if (now.isAfter(trip.getDepartureTime().plusHours(12))) {
            throw new RuntimeException("L'heure de départ est passée depuis trop longtemps");
        }

        trip.setStatus(TripStatus.IN_PROGRESS);
        trip.setStartedAt(now);

        String driverFirst = driver.getFirstName();
        List<Booking> bookings =
                bookingRepository.findByTripIdAndStatusIn(trip.getId(), ACTIVE_BOOKINGS);

        bookings.forEach(b -> {
            if (b.getStatus() == BookingStatus.PENDING) {
                // Demande jamais validée : elle tombe
                b.setStatus(BookingStatus.CANCELLED);
                notificationService.createNotificationForTrip(
                        trip.getId(), b.getPassenger(),
                        "Demande non validée",
                        "Le trajet " + trip.getDepartureCity() + " → " + trip.getDestinationCity()
                                + " est parti sans que ta demande soit acceptée.");
            } else {
                notificationService.createNotificationForTrip(
                        trip.getId(), b.getPassenger(),
                        "Ton conducteur est parti 🚗",
                        "Vérifie que c'est bien " + driverFirst + " au volant (photo dans l'app). "
                                + "Touche ici pour confirmer ou signaler.");
            }
        });
        bookingRepository.saveAll(bookings);

        return toResponse(tripRepository.save(trip));
    }

    /* Photo obligatoire et compte non suspendu pour conduire. */
    private void checkCanDrive(User user) {
        User fresh = userRepository.findById(user.getId()).orElse(user);
        if (fresh.isSuspended()) {
            throw new RuntimeException(
                    "Ton compte conducteur est suspendu le temps d'une vérification. Contacte le support.");
        }
        if (!fresh.hasPhoto()) {
            throw new RuntimeException(
                    "Ajoute d'abord ta photo de profil (onglet Profil) : les passagers doivent pouvoir te reconnaître.");
        }
    }

    private Trip loadOwnTrip(Long tripId, User user, String action) {

        Trip trip = tripRepository.findByIdForUpdate(tripId)
                .orElseThrow(() ->
                        new RuntimeException("Trajet introuvable")
                );

        // Seul le conducteur peut agir sur son trajet
        if (!trip.getDriver().getId().equals(user.getId())) {
            throw new RuntimeException(
                    "Vous n'êtes pas autorisé à " + action + " ce trajet"
            );
        }

        return trip;
    }

    private TripResponse toResponse(Trip trip) {

        return new TripResponse(
                trip.getId(),
                trip.getDriver().getId(),
                trip.getDriver().getFirstName()
                        + " "
                        + trip.getDriver().getLastName(),
                trip.getDriver().getRating(),
                trip.getVehicle().getId(),
                trip.getVehicle().getBrand(),
                trip.getVehicle().getModel(),
                trip.getDepartureCity(),
                trip.getDestinationCity(),
                trip.getDepartureTime(),
                trip.getPrice(),
                trip.getAvailableSeats(),
                trip.getStatus().name(),
                trip.getDescription(),
                trip.getAutoAccept() == null || trip.getAutoAccept(),
                Photos.url(trip.getDriver()),
                trip.getVehicle().getColor(),
                trip.getStartedAt()
        );
    }
}
