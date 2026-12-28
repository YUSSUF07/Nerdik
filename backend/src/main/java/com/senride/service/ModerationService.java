package com.senride.service;

import com.senride.dto.moderation.BlockedUserResponse;
import com.senride.dto.moderation.ReportRequest;
import com.senride.entity.ReportReason;
import com.senride.entity.User;
import com.senride.entity.UserBlock;
import com.senride.entity.UserReport;
import com.senride.repository.UserBlockRepository;
import com.senride.repository.UserReportRepository;
import com.senride.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/*
 * Signaler et bloquer un utilisateur (exigé par l'App Store et Google Play
 * pour toute app où des inconnus se rencontrent).
 */
@Service
public class ModerationService {

    private static final Logger log = LoggerFactory.getLogger(ModerationService.class);

    private final UserRepository userRepository;
    private final UserBlockRepository blockRepository;
    private final UserReportRepository reportRepository;

    public ModerationService(UserRepository userRepository,
                             UserBlockRepository blockRepository,
                             UserReportRepository reportRepository) {
        this.userRepository = userRepository;
        this.blockRepository = blockRepository;
        this.reportRepository = reportRepository;
    }

    @Transactional
    public void report(User reporter, Long reportedId, ReportRequest request) {
        User reported = loadOther(reporter, reportedId, "signaler");

        LocalDateTime dayAgo = LocalDateTime.now().minusDays(1);
        if (reportRepository.countByReporterIdAndCreatedAtAfter(reporter.getId(), dayAgo) >= 10) {
            throw new RuntimeException("Tu as envoyé beaucoup de signalements aujourd'hui. Réessaie demain.");
        }

        // Un seul signalement par personne et par jour suffit
        if (!reportRepository.existsByReporterIdAndReportedIdAndCreatedAtAfter(
                reporter.getId(), reported.getId(), dayAgo)) {

            String details = request.details() == null ? null : request.details().trim();
            reportRepository.save(UserReport.builder()
                    .reporter(reporter)
                    .reported(reported)
                    .reason(request.reason())
                    .details(details == null || details.isEmpty() ? null : details)
                    .tripId(request.tripId())
                    .handled(false)
                    .build());

            // Visible dans les journaux du serveur (et dans Sentry si configuré)
            log.warn("SIGNALEMENT : utilisateur {} signalé par {} — motif {}",
                    reported.getId(), reporter.getId(), request.reason());
        }

        if (Boolean.TRUE.equals(request.alsoBlock())) {
            block(reporter, reportedId);
        }
    }

    @Transactional
    public void block(User blocker, Long blockedId) {
        User blocked = loadOther(blocker, blockedId, "bloquer");
        if (blockRepository.findByBlockerIdAndBlockedId(blocker.getId(), blocked.getId()).isEmpty()) {
            blockRepository.save(UserBlock.builder()
                    .blocker(userRepository.getReferenceById(blocker.getId()))
                    .blocked(blocked)
                    .build());
        }
    }

    @Transactional
    public void unblock(User blocker, Long blockedId) {
        blockRepository.findByBlockerIdAndBlockedId(blocker.getId(), blockedId)
                .ifPresent(blockRepository::delete);
    }

    @Transactional(readOnly = true)
    public List<BlockedUserResponse> blockedUsers(User user) {
        return blockRepository.findByBlockerIdOrderByCreatedAtDesc(user.getId()).stream()
                .map(b -> new BlockedUserResponse(
                        b.getBlocked().getId(),
                        b.getBlocked().getFirstName(),
                        b.getBlocked().getLastName(),
                        b.getCreatedAt()))
                .toList();
    }

    /*
     * Un passager dit que la personne au volant n'est pas celle du profil.
     * Le compte conducteur est suspendu en attendant que l'équipe vérifie
     * (table user_reports, motif FAUX_PROFIL).
     */
    @Transactional
    public void reportWrongDriver(User passenger, User driver, Long tripId, String details) {
        String text = "Au départ, le passager indique que la personne au volant "
                + "n'est pas celle de la photo du profil.";
        if (details != null && !details.isBlank()) {
            text += " Précisions : " + details.trim();
        }
        reportRepository.save(UserReport.builder()
                .reporter(passenger)
                .reported(driver)
                .reason(ReportReason.FAUX_PROFIL)
                .details(text)
                .tripId(tripId)
                .handled(false)
                .build());

        if (!driver.isSuspended()) {
            driver.setSuspended(true);
            driver.setSuspendedAt(LocalDateTime.now());
            driver.setSuspendedReason("Conducteur différent signalé sur le trajet " + tripId);
            userRepository.save(driver);
        }
        log.warn("CONDUCTEUR NON CONFORME : compte {} suspendu après signalement de {} (trajet {})",
                driver.getId(), passenger.getId(), tripId);
    }

    /** Utilisateurs à cacher pour cet utilisateur, dans les deux sens. */
    @Transactional(readOnly = true)
    public Set<Long> hiddenFor(Long userId) {
        Set<Long> ids = new HashSet<>(blockRepository.findBlockedIds(userId));
        ids.addAll(blockRepository.findBlockerIds(userId));
        return ids;
    }

    @Transactional(readOnly = true)
    public boolean isBlockedBetween(Long a, Long b) {
        return blockRepository.existsBetween(a, b);
    }

    private User loadOther(User me, Long otherId, String verb) {
        if (me.getId().equals(otherId)) {
            throw new RuntimeException("Tu ne peux pas te " + verb + " toi-même");
        }
        User other = userRepository.findById(otherId)
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable"));
        if (other.isDeleted()) {
            throw new RuntimeException("Ce compte a été supprimé");
        }
        return other;
    }
}
