package com.senride.service;

import com.senride.entity.PasswordResetCode;
import com.senride.entity.User;
import com.senride.repository.PasswordResetCodeRepository;
import com.senride.repository.UserRepository;
import com.senride.sms.SmsSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Optional;

/*
 * Mot de passe oublié :
 *  1. requestCode(phone)  -> envoie un code à 6 chiffres par SMS (valable 10 min)
 *  2. resetPassword(...)  -> vérifie le code et change le mot de passe
 *
 * Protections :
 *  - on ne révèle jamais si un numéro existe (même réponse dans tous les cas)
 *  - 1 code par minute maximum pour un même numéro
 *  - 5 essais maximum par code
 *  - le code est stocké chiffré (BCrypt) et utilisable une seule fois
 */
@Service
public class PasswordResetService {

    private static final int CODE_VALIDITY_MINUTES = 10;
    private static final int RESEND_DELAY_SECONDS = 60;
    private static final int MAX_ATTEMPTS = 5;

    private final SecureRandom random = new SecureRandom();

    private final UserRepository userRepository;
    private final PasswordResetCodeRepository codeRepository;
    private final PasswordEncoder passwordEncoder;
    private final SmsSender smsSender;

    public PasswordResetService(
            UserRepository userRepository,
            PasswordResetCodeRepository codeRepository,
            PasswordEncoder passwordEncoder,
            SmsSender smsSender
    ) {
        this.userRepository = userRepository;
        this.codeRepository = codeRepository;
        this.passwordEncoder = passwordEncoder;
        this.smsSender = smsSender;
    }

    @Transactional
    public void requestCode(String phone) {

        Optional<User> found = userRepository.findByPhone(phone);

        // Numéro inconnu : on ne dit rien (évite de deviner qui est inscrit)
        if (found.isEmpty()) {
            return;
        }

        User user = found.get();

        // Anti-spam : un seul code par minute
        codeRepository.findFirstByUserIdOrderByCreatedAtDesc(user.getId())
                .ifPresent(last -> {
                    if (last.getCreatedAt().isAfter(
                            LocalDateTime.now().minusSeconds(RESEND_DELAY_SECONDS))) {
                        throw new RuntimeException(
                                "Un code vient d'être envoyé. Patiente une minute avant d'en demander un autre."
                        );
                    }
                });

        String code = String.format("%06d", random.nextInt(1_000_000));

        codeRepository.save(
                PasswordResetCode.builder()
                        .user(user)
                        .codeHash(passwordEncoder.encode(code))
                        .expiresAt(LocalDateTime.now().plusMinutes(CODE_VALIDITY_MINUTES))
                        .attempts(0)
                        .used(false)
                        .build()
        );

        smsSender.send(
                user.getPhone(),
                "Covoiturage Sénégal : ton code est " + code
                        + ". Il expire dans " + CODE_VALIDITY_MINUTES + " minutes. Ne le partage avec personne."
        );
    }

    @Transactional(noRollbackFor = RuntimeException.class)
    public void resetPassword(String phone, String code, String newPassword) {

        RuntimeException invalid =
                new RuntimeException("Code invalide ou expiré. Demande un nouveau code.");

        User user = userRepository.findByPhone(phone).orElseThrow(() -> invalid);

        PasswordResetCode reset = codeRepository
                .findFirstByUserIdOrderByCreatedAtDesc(user.getId())
                .orElseThrow(() -> invalid);

        if (reset.getUsed()
                || reset.getExpiresAt().isBefore(LocalDateTime.now())
                || reset.getAttempts() >= MAX_ATTEMPTS) {
            throw invalid;
        }

        if (!passwordEncoder.matches(code, reset.getCodeHash())) {
            // On compte l'essai raté (enregistré même si on lève une erreur)
            reset.setAttempts(reset.getAttempts() + 1);
            codeRepository.save(reset);
            int left = MAX_ATTEMPTS - reset.getAttempts();
            throw new RuntimeException(
                    left > 0
                            ? "Code incorrect. Il te reste " + left + " essai" + (left > 1 ? "s" : "") + "."
                            : "Trop d'essais. Demande un nouveau code."
            );
        }

        reset.setUsed(true);
        codeRepository.save(reset);

        user.setPassword(passwordEncoder.encode(newPassword));
        // Déconnecte tous les téléphones connectés à ce compte
        user.revokeSessions();
        user.setExpoPushToken(null);
        userRepository.save(user);
    }
}
