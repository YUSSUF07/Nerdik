package com.senride.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/*
 * Photo de profil, stockée dans la base (et pas sur le disque du serveur,
 * qui est effacé à chaque mise à jour chez Railway ou Render).
 * L'image est redimensionnée à 640 px et vidée de ses métadonnées (GPS…).
 */
@Entity
@Table(name = "user_photos")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserPhoto {

    @Id
    private Long userId;

    @Column(nullable = false)
    private byte[] data;

    @Column(nullable = false)
    private String contentType;

    @Column(nullable = false)
    private LocalDateTime updatedAt;
}
