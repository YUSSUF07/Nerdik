package com.senride.controller;

import com.senride.dto.user.UserResponse;
import com.senride.entity.User;
import com.senride.photo.PhotoService;
import com.senride.service.UserService;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/users")
public class PhotoController {

    private final PhotoService photoService;
    private final UserService userService;

    public PhotoController(PhotoService photoService, UserService userService) {
        this.photoService = photoService;
        this.userService = userService;
    }

    // Envoyer ma photo de profil (prise avec l'appareil photo de l'app)
    @PostMapping(value = "/me/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public UserResponse upload(
            @AuthenticationPrincipal User user,
            @RequestParam("photo") MultipartFile photo
    ) {
        return userService.toResponse(photoService.upload(user, photo));
    }

    // Afficher la photo d'un utilisateur (réservé aux utilisateurs connectés)
    @GetMapping("/{id}/photo")
    public ResponseEntity<byte[]> photo(@PathVariable Long id) {
        return photoService.find(id)
                .map(p -> ResponseEntity.ok()
                        .contentType(MediaType.parseMediaType(p.getContentType()))
                        // l'adresse contient ?v=… : une nouvelle photo = une nouvelle adresse
                        .cacheControl(CacheControl.maxAge(7, TimeUnit.DAYS).cachePrivate())
                        .body(p.getData()))
                .orElse(ResponseEntity.notFound().build());
    }

    // Photo envoyée en base64 dans du JSON : { "image": "..." }
    @PostMapping(value = "/me/photo-base64", consumes = MediaType.APPLICATION_JSON_VALUE)
    public UserResponse uploadBase64(
            @AuthenticationPrincipal User user,
            @RequestBody java.util.Map<String, String> body
    ) {
        return userService.toResponse(photoService.uploadBase64(user, body.get("image")));
    }
}
