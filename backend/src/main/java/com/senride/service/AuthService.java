package com.senride.service;

import com.senride.dto.auth.AuthResponse;
import com.senride.dto.auth.LoginRequest;
import com.senride.dto.auth.RegisterRequest;
import com.senride.entity.Role;
import com.senride.entity.User;
import com.senride.repository.UserRepository;
import com.senride.security.JwtService;
import com.senride.security.LoginAttemptService;
import java.time.LocalDateTime;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final LoginAttemptService attempts;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder, JwtService jwtService,
            LoginAttemptService attempts
    ) {
        this.attempts = attempts;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public AuthResponse register(RegisterRequest request) {

        // Vérifier si le numéro existe déjà
        if (userRepository.existsByPhone(request.phone())) {
            throw new RuntimeException(
                    "Ce numéro de téléphone est déjà utilisé"
            );
        }

        // Vérifier si l'email est déjà pris
        if (request.email() != null && !request.email().isBlank()
                && userRepository.existsByEmailIgnoreCase(request.email())) {
            throw new RuntimeException(
                    "Cet email est déjà utilisé"
            );
        }

        // Créer l'utilisateur
        User user = User.builder()
                .firstName(request.firstName())
                .lastName(request.lastName())
                .phone(request.phone())
                .email(request.email() == null || request.email().isBlank() ? null : request.email().trim())
                .password(passwordEncoder.encode(request.password()))
                .role(Role.PASSENGER)
                .termsAcceptedAt(LocalDateTime.now())
                .build();

        //  Enregistrer dans PostgreSQL
        User savedUser = userRepository.save(user);

        // Connecter directement l'utilisateur après l'inscription
        String token = jwtService.generateToken(savedUser);

        return new AuthResponse(
                token,
                savedUser.getId(),
                savedUser.getFirstName(),
                savedUser.getLastName(),
                savedUser.getPhone(),
                savedUser.getRole().name()
        );
    }

    public AuthResponse login(LoginRequest request, String clientIp) {

        String phoneKey = "phone:" + request.phone();
        String ipKey = "ip:" + clientIp;

        // Bloqué après trop d'essais ratés (force brute)
        attempts.check(phoneKey, 5);
        attempts.check(ipKey, 20);

        User user = userRepository.findByPhone(request.phone())
                .filter(u -> !u.isDeleted())
                .orElse(null);

        if (user == null || !passwordEncoder.matches(request.password(), user.getPassword())) {
            attempts.recordFailure(phoneKey);
            attempts.recordFailure(ipKey);
            throw new RuntimeException(
                    "Numéro de téléphone ou mot de passe incorrect"
            );
        }

        attempts.reset(phoneKey);

        String token = jwtService.generateToken(user);

        return new AuthResponse(
                token,
                user.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getPhone(),
                user.getRole().name()
        );
    }
}