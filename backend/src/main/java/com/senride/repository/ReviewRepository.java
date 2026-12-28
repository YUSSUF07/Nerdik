package com.senride.repository;

import com.senride.entity.Review;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReviewRepository
        extends JpaRepository<Review, Long> {

    List<Review> findByReviewedUserId(Long userId);

    boolean existsByTripIdAndReviewerIdAndReviewedUserId(
            Long tripId,
            Long reviewerId,
            Long reviewedUserId
    );
}