package com.senride.service;

import com.senride.dto.vehicle.VehicleRequest;
import com.senride.dto.vehicle.VehicleResponse;
import com.senride.entity.Role;
import com.senride.entity.User;
import com.senride.repository.UserRepository;
import org.springframework.transaction.annotation.Transactional;
import com.senride.entity.Vehicle;
import com.senride.repository.VehicleRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class VehicleService {

    private final VehicleRepository vehicleRepository;
    private final UserRepository userRepository;

    public VehicleService(VehicleRepository vehicleRepository, UserRepository userRepository) {
        this.vehicleRepository = vehicleRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public VehicleResponse createVehicle(
            VehicleRequest request,
            User user
    ) {

        String plate = request.plateNumber().trim().toUpperCase();

        if (vehicleRepository.existsByPlateNumberIgnoreCase(plate)) {
            throw new RuntimeException(
                    "Cette immatriculation est déjà enregistrée"
            );
        }

        Vehicle vehicle = Vehicle.builder()
                .user(user)
                .brand(request.brand())
                .model(request.model())
                .color(request.color())
                .plateNumber(plate)
                .seats(request.seats())
                .build();

        Vehicle savedVehicle = vehicleRepository.save(vehicle);

        // Ajouter un véhicule fait de l'utilisateur un conducteur
        if (user.getRole() == Role.PASSENGER) {
            user.setRole(Role.DRIVER);
            userRepository.save(user);
        }

        return toResponse(savedVehicle);
    }

    public List<VehicleResponse> getMyVehicles(User user) {

        return vehicleRepository
                .findByUserId(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private VehicleResponse toResponse(Vehicle vehicle) {

        return new VehicleResponse(
                vehicle.getId(),
                vehicle.getBrand(),
                vehicle.getModel(),
                vehicle.getColor(),
                vehicle.getPlateNumber(),
                vehicle.getSeats()
        );
    }
}