package com.senride.service;

import com.senride.dto.review.ReviewRequest;
import com.senride.dto.review.ReviewResponse;
import com.senride.entity.*;
import com.senride.repository.BookingRepository;
import com.senride.repository.ReviewRepository;
import com.senride.repository.TripRepository;
import com.senride.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final TripRepository tripRepository;
    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;

    public ReviewService(
            ReviewRepository reviewRepository,
            TripRepository tripRepository,
            UserRepository userRepository,
            BookingRepository bookingRepository
    ) {
        this.reviewRepository = reviewRepository;
        this.tripRepository = tripRepository;
        this.userRepository = userRepository;
        this.bookingRepository = bookingRepository;
    }

    @Transactional
    public ReviewResponse createReview(
            ReviewRequest request,
            User reviewer
    ) {

        // 1. Récupérer le trajet
        Trip trip = tripRepository.findById(request.tripId())
                .orElseThrow(() ->
                        new RuntimeException("Trajet introuvable")
                );

        // 2. Vérifier que le trajet est terminé
        if (trip.getStatus() != TripStatus.COMPLETED) {
            throw new RuntimeException(
                    "Vous pourrez donner un avis une fois le trajet terminé"
            );
        }

        // 3. Récupérer l'utilisateur à noter
        User reviewedUser = userRepository
                .findById(request.reviewedUserId())
                .orElseThrow(() ->
                        new RuntimeException("Utilisateur introuvable")
                );

        // 4. Impossible de se noter soi-même
        if (reviewer.getId().equals(reviewedUser.getId())) {
            throw new RuntimeException(
                    "Vous ne pouvez pas vous noter vous-même"
            );
        }

        // 5. Déterminer qui est le conducteur
        boolean reviewerIsDriver =
                trip.getDriver()
                        .getId()
                        .equals(reviewer.getId());

        boolean reviewedUserIsDriver =
                trip.getDriver()
                        .getId()
                        .equals(reviewedUser.getId());

        // Réservations considérées comme valides
        List<BookingStatus> validStatuses =
                List.of(BookingStatus.COMPLETED);

        /*
         * CAS 1 :
         * Un passager note le conducteur.
         */
        if (!reviewerIsDriver && reviewedUserIsDriver) {

            boolean passengerParticipated =
                    bookingRepository
                            .existsByTripIdAndPassengerIdAndStatusIn(
                                    trip.getId(),
                                    reviewer.getId(),
                                    validStatuses
                            );

            if (!passengerParticipated) {
                throw new RuntimeException(
                        "Vous n'avez pas participé à ce trajet"
                );
            }

            /*
             * CAS 2 :
             * Le conducteur note un passager.
             */
        } else if (reviewerIsDriver && !reviewedUserIsDriver) {

            boolean passengerParticipated =
                    bookingRepository
                            .existsByTripIdAndPassengerIdAndStatusIn(
                                    trip.getId(),
                                    reviewedUser.getId(),
                                    validStatuses
                            );

            if (!passengerParticipated) {
                throw new RuntimeException(
                        "Cet utilisateur n'a pas participé à ce trajet"
                );
            }

        } else {

            /*
             * Pour notre MVP :
             * passager -> passager n'est pas autorisé.
             */
            throw new RuntimeException(
                    "Cet avis n'est pas autorisé pour ce trajet"
            );
        }

        // 6. Vérifier qu'un avis identique n'existe pas déjà
        boolean alreadyReviewed =
                reviewRepository
                        .existsByTripIdAndReviewerIdAndReviewedUserId(
                                trip.getId(),
                                reviewer.getId(),
                                reviewedUser.getId()
                        );

        if (alreadyReviewed) {
            throw new RuntimeException(
                    "Vous avez déjà donné un avis à cet utilisateur pour ce trajet"
            );
        }

        // 7. Créer l'avis
        Review review = Review.builder()
                .trip(trip)
                .reviewer(reviewer)
                .reviewedUser(reviewedUser)
                .rating(request.rating())
                .comment(request.comment())
                .build();

        // 8. Sauvegarder l'avis
        Review savedReview =
                reviewRepository.save(review);

        // 9. Recalculer la note moyenne
        // de l'utilisateur évalué
        updateUserRating(reviewedUser);

        // 10. Retourner le DTO
        return toResponse(savedReview);
    }

    @Transactional(readOnly = true)
    public List<ReviewResponse> getReviewsForUser(Long userId) {

        if (!userRepository.existsById(userId)) {
            throw new RuntimeException(
                    "Utilisateur introuvable"
            );
        }

        return reviewRepository
                .findByReviewedUserId(userId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private void updateUserRating(User user) {

        List<Review> reviews =
                reviewRepository.findByReviewedUserId(
                        user.getId()
                );

        double average = reviews.stream()
                .mapToInt(Review::getRating)
                .average()
                .orElse(0.0);

        user.setRating(average);

        userRepository.save(user);
    }

    private ReviewResponse toResponse(Review review) {

        return new ReviewResponse(
                review.getId(),
                review.getTrip().getId(),
                review.getReviewer().getId(),
                review.getReviewer().getFirstName()
                        + " "
                        + review.getReviewer().getLastName(),
                review.getReviewedUser().getId(),
                review.getReviewedUser().getFirstName()
                        + " "
                        + review.getReviewedUser().getLastName(),
                review.getRating(),
                review.getComment(),
                review.getCreatedAt()
        );
    }
}