package com.senride.service;

import com.senride.dto.booking.BookingRequest;
import com.senride.dto.booking.BookingResponse;
import com.senride.dto.booking.PassengerBookingResponse;
import com.senride.entity.*;
import com.senride.repository.BookingRepository;
import com.senride.repository.ReviewRepository;
import com.senride.repository.TripRepository;
import com.senride.photo.Photos;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

@Service
public class BookingService {

    private static final DateTimeFormatter DATE_FR =
            DateTimeFormatter.ofPattern("dd/MM 'à' HH:mm", Locale.FRENCH);

    // Réservations qui occupent une place
    private static final List<BookingStatus> ACTIVE =
            List.of(BookingStatus.CONFIRMED, BookingStatus.PENDING);

    private final BookingRepository bookingRepository;
    private final TripRepository tripRepository;
    private final ReviewRepository reviewRepository;
    private final NotificationService notificationService;
    private final ModerationService moderationService;

    public BookingService(
            BookingRepository bookingRepository,
            TripRepository tripRepository,
            ReviewRepository reviewRepository,
            NotificationService notificationService,
            ModerationService moderationService
    ) {
        this.moderationService = moderationService;
        this.bookingRepository = bookingRepository;
        this.tripRepository = tripRepository;
        this.reviewRepository = reviewRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public BookingResponse createBooking(
            BookingRequest request,
            User passenger
    ) {

        // Verrou : deux réservations simultanées sur ce trajet
        // sont traitées l'une après l'autre (pas de surréservation)
        Trip trip = tripRepository.findByIdForUpdate(request.tripId())
                .orElseThrow(() ->
                        new RuntimeException("Trajet introuvable")
                );

        if (trip.getStatus() != TripStatus.ACTIVE) {
            throw new RuntimeException(
                    "Ce trajet n'est plus disponible"
            );
        }

        if (trip.getDepartureTime().isBefore(java.time.LocalDateTime.now())) {
            throw new RuntimeException(
                    "Ce trajet est déjà parti"
            );
        }

        if (trip.getDriver().getId().equals(passenger.getId())) {
            throw new RuntimeException(
                    "Vous ne pouvez pas réserver votre propre trajet"
            );
        }

        if (trip.getDriver().isSuspended()
                || moderationService.isBlockedBetween(trip.getDriver().getId(), passenger.getId())) {
            throw new RuntimeException("Ce trajet n'est plus disponible");
        }

        if (bookingRepository.existsByTripIdAndPassengerIdAndStatusIn(
                trip.getId(),
                passenger.getId(),
                ACTIVE
        )) {
            throw new RuntimeException(
                    "Vous avez déjà une réservation pour ce trajet"
            );
        }

        if (request.seatsBooked() > trip.getAvailableSeats()) {
            throw new RuntimeException(
                    trip.getAvailableSeats() == 0
                            ? "Ce trajet est complet"
                            : "Il ne reste que " + seats(trip.getAvailableSeats()) + " sur ce trajet"
            );
        }

        boolean autoAccept = trip.getAutoAccept() == null || trip.getAutoAccept();

        Booking booking = Booking.builder()
                .trip(trip)
                .passenger(passenger)
                .seatsBooked(request.seatsBooked())
                .status(autoAccept ? BookingStatus.CONFIRMED : BookingStatus.PENDING)
                .build();

        // Les places sont bloquées tout de suite, même en attente de validation
        takeSeats(trip, request.seatsBooked());
        tripRepository.save(trip);

        Booking savedBooking =
                bookingRepository.save(booking);

        if (autoAccept) {
            notificationService.createNotificationForTrip(
                trip.getId(),
                    trip.getDriver(),
                    "Nouvelle réservation",
                    fullName(passenger) + " a réservé "
                            + seats(request.seatsBooked()) + " pour "
                            + route(trip) + " (" + passenger.getPhone() + ")."
            );
            notificationService.createNotificationForTrip(
                trip.getId(),
                    passenger,
                    "Réservation confirmée",
                    "Ta place pour " + route(trip) + " est réservée. Conducteur : "
                            + fullName(trip.getDriver()) + " (" + trip.getDriver().getPhone() + ")."
            );
        } else {
            notificationService.createNotificationForTrip(
                trip.getId(),
                    trip.getDriver(),
                    "Nouvelle demande de réservation",
                    fullName(passenger) + " demande " + seats(request.seatsBooked())
                            + " pour " + route(trip) + ". Accepte ou refuse dans le détail du trajet."
            );
            notificationService.createNotificationForTrip(
                trip.getId(),
                    passenger,
                    "Demande envoyée",
                    "Ta demande pour " + route(trip)
                            + " a été envoyée au conducteur. Tu seras prévenu de sa réponse."
            );
        }

        return toResponse(savedBooking);
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getMyBookings(User passenger) {

        return bookingRepository
                .findByPassengerId(passenger.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    /*
     * Liste des passagers d'un trajet.
     * Réservée au conducteur de ce trajet.
     */
    @Transactional(readOnly = true)
    public List<PassengerBookingResponse> getTripBookings(
            Long tripId,
            User driver
    ) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() ->
                        new RuntimeException("Trajet introuvable")
                );

        if (!trip.getDriver().getId().equals(driver.getId())) {
            throw new RuntimeException(
                    "Seul le conducteur peut voir les passagers de ce trajet"
            );
        }

        return bookingRepository
                .findByTripId(tripId)
                .stream()
                .map(b -> new PassengerBookingResponse(
                        b.getId(),
                        b.getPassenger().getId(),
                        fullName(b.getPassenger()),
                        b.getPassenger().getPhone(),
                        b.getPassenger().getRating(),
                        b.getSeatsBooked(),
                        b.getStatus().name(),
                        b.getBookedAt(),
                        reviewRepository.existsByTripIdAndReviewerIdAndReviewedUserId(
                                tripId, driver.getId(), b.getPassenger().getId()
                        ),
                        Photos.url(b.getPassenger()),
                        b.getIdentityConfirmed()
                ))
                .toList();
    }

    /* ---------- Validation par le conducteur ---------- */

    @Transactional
    public BookingResponse acceptBooking(Long bookingId, User driver) {

        Booking booking = loadPendingForDriver(bookingId, driver);

        booking.setStatus(BookingStatus.CONFIRMED);
        Booking saved = bookingRepository.save(booking);

        Trip trip = booking.getTrip();
        notificationService.createNotificationForTrip(
                trip.getId(),
                booking.getPassenger(),
                "Réservation acceptée",
                "Bonne nouvelle ! " + fullName(driver) + " a accepté ta demande pour "
                        + route(trip) + ". Contact : " + driver.getPhone() + "."
        );

        return toResponse(saved);
    }

    @Transactional
    public BookingResponse rejectBooking(Long bookingId, User driver) {

        Booking booking = loadPendingForDriver(bookingId, driver);
        Trip trip = booking.getTrip();

        // Rendre les places
        releaseSeats(trip, booking.getSeatsBooked());
        tripRepository.save(trip);

        booking.setStatus(BookingStatus.CANCELLED);
        Booking saved = bookingRepository.save(booking);

        notificationService.createNotificationForTrip(
                trip.getId(),
                booking.getPassenger(),
                "Réservation refusée",
                "Le conducteur n'a pas pu accepter ta demande pour " + route(trip)
                        + ". Cherche un autre trajet dans l'app."
        );

        return toResponse(saved);
    }

    private Booking loadPendingForDriver(Long bookingId, User driver) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() ->
                        new RuntimeException("Réservation introuvable")
                );

        // Verrouiller le trajet pendant la décision
        Trip trip = tripRepository.findByIdForUpdate(booking.getTrip().getId())
                .orElseThrow(() -> new RuntimeException("Trajet introuvable"));

        if (!trip.getDriver().getId().equals(driver.getId())) {
            throw new RuntimeException(
                    "Seul le conducteur de ce trajet peut répondre à cette demande"
            );
        }

        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new RuntimeException(
                    "Cette demande a déjà été traitée"
            );
        }

        return booking;
    }

    /* ---------- Annulation par le passager ---------- */

    @Transactional
    public BookingResponse cancelBooking(
            Long bookingId,
            User passenger
    ) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() ->
                        new RuntimeException("Réservation introuvable")
                );

        // Vérifier que la réservation appartient
        // bien à l'utilisateur connecté
        if (!booking.getPassenger().getId()
                .equals(passenger.getId())) {

            throw new RuntimeException(
                    "Vous n'êtes pas autorisé à annuler cette réservation"
            );
        }

        if (!ACTIVE.contains(booking.getStatus())) {
            throw new RuntimeException(
                    "Cette réservation ne peut plus être annulée"
            );
        }

        Trip trip = tripRepository.findByIdForUpdate(booking.getTrip().getId())
                .orElseThrow(() -> new RuntimeException("Trajet introuvable"));

        if (trip.getStatus() == TripStatus.IN_PROGRESS) {
            throw new RuntimeException("Le trajet a déjà commencé");
        }

        // Remettre les places dans le trajet
        releaseSeats(trip, booking.getSeatsBooked());

        booking.setStatus(BookingStatus.CANCELLED);

        tripRepository.save(trip);

        Booking savedBooking =
                bookingRepository.save(booking);

        // Prévenir le conducteur
        notificationService.createNotificationForTrip(
                trip.getId(),
                trip.getDriver(),
                "Réservation annulée",
                fullName(passenger) + " a annulé "
                        + seats(booking.getSeatsBooked()) + " pour "
                        + route(trip) + "."
        );

        return toResponse(savedBooking);
    }

    /* ---------- Gestion des places ---------- */

    private static void takeSeats(Trip trip, int n) {
        trip.setAvailableSeats(trip.getAvailableSeats() - n);
        if (trip.getAvailableSeats() <= 0) {
            trip.setStatus(TripStatus.FULL);
        }
    }

    private static void releaseSeats(Trip trip, int n) {
        trip.setAvailableSeats(trip.getAvailableSeats() + n);
        // Si le trajet était complet, il redevient disponible
        if (trip.getStatus() == TripStatus.FULL) {
            trip.setStatus(TripStatus.ACTIVE);
        }
    }

    /*
     * Au départ, le passager répond : « C'est bien lui au volant ? »
     * Non => signalement + suspension du compte conducteur en attendant la vérification.
     */
    @Transactional
    public BookingResponse answerDriverCheck(Long bookingId, User passenger, boolean confirmed, String details) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Réservation introuvable"));

        if (!booking.getPassenger().getId().equals(passenger.getId())) {
            throw new RuntimeException("Cette réservation n'est pas la tienne");
        }

        Trip trip = booking.getTrip();
        boolean ongoing = trip.getStatus() == TripStatus.IN_PROGRESS
                && booking.getStatus() == BookingStatus.CONFIRMED;
        boolean justFinished = trip.getStatus() == TripStatus.COMPLETED
                && booking.getStatus() == BookingStatus.COMPLETED
                && trip.getStartedAt() != null
                && trip.getStartedAt().isAfter(LocalDateTime.now().minusHours(24));

        if (!ongoing && !justFinished) {
            throw new RuntimeException("Cette vérification n'est possible qu'une fois le trajet démarré");
        }
        if (booking.getIdentityConfirmed() != null) {
            throw new RuntimeException("Tu as déjà répondu");
        }

        booking.setIdentityConfirmed(confirmed);
        booking.setIdentityAnsweredAt(LocalDateTime.now());
        bookingRepository.save(booking);

        if (!confirmed) {
            User driver = trip.getDriver();
            moderationService.reportWrongDriver(passenger, driver, trip.getId(), details);
            notificationService.createNotificationForTrip(
                    trip.getId(), driver,
                    "Compte conducteur suspendu",
                    "Un passager indique que tu n'étais pas au volant du trajet "
                            + trip.getDepartureCity() + " → " + trip.getDestinationCity()
                            + ". Tu ne peux plus publier de trajet le temps de la vérification. "
                            + "Contacte le support si c'est une erreur.");
        }

        return toResponse(booking);
    }

    private BookingResponse toResponse(Booking booking) {

        Trip trip = booking.getTrip();
        User driver = trip.getDriver();

        BigDecimal totalPrice =
                trip.getPrice()
                        .multiply(
                                BigDecimal.valueOf(
                                        booking.getSeatsBooked()
                                )
                        );

        // Le numéro du conducteur n'est donné qu'une fois la place confirmée
        boolean showPhone = booking.getStatus() == BookingStatus.CONFIRMED
                || booking.getStatus() == BookingStatus.COMPLETED;

        boolean reviewed = booking.getStatus() == BookingStatus.COMPLETED
                && reviewRepository.existsByTripIdAndReviewerIdAndReviewedUserId(
                        trip.getId(), booking.getPassenger().getId(), driver.getId()
                );

        return new BookingResponse(
                booking.getId(),
                trip.getId(),
                trip.getDepartureCity(),
                trip.getDestinationCity(),
                trip.getDepartureTime(),
                booking.getSeatsBooked(),
                totalPrice,
                booking.getStatus().name(),
                booking.getBookedAt(),
                driver.getId(),
                fullName(driver),
                showPhone ? driver.getPhone() : null,
                reviewed,
                trip.getStatus().name(),
                Photos.url(driver),
                trip.getVehicle().getBrand(),
                trip.getVehicle().getModel(),
                trip.getVehicle().getColor(),
                showPhone ? trip.getVehicle().getPlateNumber() : null,
                booking.getIdentityConfirmed()
        );
    }

    /* ---------- Petits utilitaires de texte ---------- */

    private static String fullName(User u) {
        return u.getFirstName() + " " + u.getLastName();
    }

    private static String seats(int n) {
        return n + (n > 1 ? " places" : " place");
    }

    private static String route(Trip t) {
        return t.getDepartureCity() + " → " + t.getDestinationCity()
                + " le " + t.getDepartureTime().format(DATE_FR);
    }
}
