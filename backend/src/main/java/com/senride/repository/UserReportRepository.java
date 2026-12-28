package com.senride.repository;

import com.senride.entity.UserReport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;

public interface UserReportRepository extends JpaRepository<UserReport, Long> {

    long countByReporterIdAndCreatedAtAfter(Long reporterId, LocalDateTime after);

    boolean existsByReporterIdAndReportedIdAndCreatedAtAfter(Long reporterId, Long reportedId, LocalDateTime after);
}
