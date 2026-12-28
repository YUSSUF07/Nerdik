package com.senride.service;

import com.senride.dto.user.ChangePasswordRequest;
import com.senride.push.ExpoPushService;
import com.senride.dto.user.UpdateProfileRequest;
import com.senride.dto.user.UserResponse;
import com.senride.entity.User;
import com.senride.entity.Role;
import com.senride.repository.UserRepository;
import com.senride.repository.VehicleRepository;
import com.senride.security.JwtService;
import com.senride.photo.PhotoService;
import com.senride.photo.Photos;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final VehicleRepository vehicleRepository;
    private final JwtService jwtService;
    private final PhotoService photoService;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder,
                       VehicleRepository vehicleRepository, JwtService jwtService,
                       PhotoService photoService) {
        this.jwtService = jwtService;
        this.photoService = photoService;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.vehicleRepository = vehicleRepository;
    }

    public UserResponse toResponse(User user) {
        // Un passager qui possède déjà un véhicule est un conducteur
        // (rattrape aussi les comptes créés avant cette règle)
        if (user.getRole() == Role.PASSENGER
                && !vehicleRepository.findByUserId(user.getId()).isEmpty()) {
            user.setRole(Role.DRIVER);
            userRepository.save(user);
        }
        return new UserResponse(
                user.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getPhone(),
                user.getEmail(),
                user.getRole().name(),
                user.getRating(),
                Photos.url(user),
                photoService.isLocked(user),
                user.isSuspended()
        );
    }

    /*
     * Modifier prénom, nom et email.
     * Le téléphone ne change pas : c'est l'identifiant de connexion.
     */
    @Transactional
    public UserResponse updateProfile(User current, UpdateProfileRequest request) {

        User user = userRepository.findById(current.getId())
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable"));

        String email = request.email() == null || request.email().isBlank()
                ? null
                : request.email().trim();

        if (email != null && userRepository.existsByEmailIgnoreCaseAndIdNot(email, user.getId())) {
            throw new RuntimeException("Cet email est déjà utilisé");
        }

        user.setFirstName(request.firstName().trim());
        user.setLastName(request.lastName().trim());
        user.setEmail(email);

        return toResponse(userRepository.save(user));
    }

    @Transactional
    public String changePassword(User current, ChangePasswordRequest request) {

        User user = userRepository.findById(current.getId())
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable"));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPassword())) {
            throw new RuntimeException("Mot de passe actuel incorrect");
        }

        user.setPassword(passwordEncoder.encode(request.newPassword()));
        // Les autres téléphones sont déconnectés ; celui-ci reçoit un nouveau jeton
        user.revokeSessions();
        userRepository.save(user);
        return jwtService.generateToken(user);
    }

    /*
     * Enregistre le téléphone de l'utilisateur pour les notifications push.
     * Un téléphone n'appartient qu'à un seul compte à la fois.
     */
    @Transactional
    public void setPushToken(User current, String token) {

        String clean = ExpoPushService.isExpoToken(token) ? token : null;

        if (clean != null) {
            userRepository.findByExpoPushToken(clean).forEach(other -> {
                if (!other.getId().equals(current.getId())) {
                    other.setExpoPushToken(null);
                    userRepository.save(other);
                }
            });
        }

        User user = userRepository.findById(current.getId())
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable"));
        user.setExpoPushToken(clean);
        userRepository.save(user);
    }
}
