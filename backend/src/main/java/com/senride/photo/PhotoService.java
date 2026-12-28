package com.senride.photo;

import com.senride.entity.User;
import com.senride.entity.UserPhoto;
import com.senride.repository.TripRepository;
import com.senride.repository.UserPhotoRepository;
import com.senride.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class PhotoService {

    private static final int MAX_SIDE = 640;
    private static final int MIN_SIDE = 200;
    private static final long MAX_BYTES = 15 * 1024 * 1024;

    private final UserRepository userRepository;
    private final UserPhotoRepository photoRepository;
    private final TripRepository tripRepository;

    public PhotoService(UserRepository userRepository, UserPhotoRepository photoRepository,
                        TripRepository tripRepository) {
        this.userRepository = userRepository;
        this.photoRepository = photoRepository;
        this.tripRepository = tripRepository;
    }

    /** true si l'utilisateur ne peut plus changer sa photo lui-même. */
    public boolean isLocked(User user) {
        return user.hasPhoto() && tripRepository.existsByDriverIdAndStartedAtIsNotNull(user.getId());
    }

    @Transactional
    public User upload(User current, MultipartFile file) {

        User user = userRepository.findById(current.getId())
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable"));

        // Une fois qu'un trajet a été démarré, les passagers ont vu cette photo :
        // on ne peut plus la remplacer par le visage de quelqu'un d'autre.
        if (isLocked(user)) {
            throw new RuntimeException(
                    "Ta photo est verrouillée car tu as déjà conduit des passagers. "
                            + "Écris au support pour la changer.");
        }

        if (file == null || file.isEmpty()) {
            throw new RuntimeException("Aucune photo reçue");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new RuntimeException("Photo trop lourde (15 Mo maximum)");
        }

        BufferedImage source;
        try (InputStream in = file.getInputStream()) {
            source = ImageIO.read(in);
        } catch (IOException e) {
            source = null;
        }
        if (source == null) {
            throw new RuntimeException("Format non reconnu : envoie une photo JPEG ou PNG");
        }
        if (Math.min(source.getWidth(), source.getHeight()) < MIN_SIDE) {
            throw new RuntimeException("Photo trop petite");
        }

        byte[] jpeg = toJpeg(resize(source));

        UserPhoto photo = photoRepository.findById(user.getId())
                .orElseGet(() -> UserPhoto.builder().userId(user.getId()).build());
        photo.setData(jpeg);
        photo.setContentType("image/jpeg");
        photo.setUpdatedAt(LocalDateTime.now());
        photoRepository.save(photo);

        user.setPhotoVersion(System.currentTimeMillis());
        return userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public Optional<UserPhoto> find(Long userId) {
        return photoRepository.findById(userId);
    }

    @Transactional
    public void delete(Long userId) {
        photoRepository.findById(userId).ifPresent(photoRepository::delete);
    }

    /* Réduit à 640 px max et supprime la transparence (le JPEG n'en a pas). */
    private static BufferedImage resize(BufferedImage src) {
        double scale = Math.min(1.0, (double) MAX_SIDE / Math.max(src.getWidth(), src.getHeight()));
        int w = (int) Math.round(src.getWidth() * scale);
        int h = (int) Math.round(src.getHeight() * scale);
        BufferedImage out = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = out.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, w, h);
        g.drawImage(src, 0, 0, w, h, null);
        g.dispose();
        return out;
    }

    /** Photo envoyée en texte (base64) par l'app : marche avec toutes les versions d'Expo. */
    @Transactional
    public User uploadBase64(User current, String base64) {
        User user = userRepository.findById(current.getId())
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable"));
        if (isLocked(user)) {
            throw new RuntimeException(
                    "Ta photo est verrouillée car tu as déjà conduit des passagers. "
                            + "Écris au support pour la changer.");
        }
        if (base64 == null || base64.isBlank()) {
            throw new RuntimeException("Aucune photo reçue");
        }
        String clean = base64.contains(",") ? base64.substring(base64.indexOf(',') + 1) : base64;
        byte[] bytes;
        try {
            bytes = java.util.Base64.getMimeDecoder().decode(clean);
        } catch (IllegalArgumentException e) {
            throw new RuntimeException("Photo illisible");
        }

        BufferedImage source;
        try (InputStream in = new java.io.ByteArrayInputStream(bytes)) {
            source = ImageIO.read(in);
        } catch (IOException e) {
            source = null;
        }
        if (source == null) {
            throw new RuntimeException("Format non reconnu : envoie une photo JPEG ou PNG");
        }
        if (Math.min(source.getWidth(), source.getHeight()) < MIN_SIDE) {
            throw new RuntimeException("Photo trop petite");
        }

        byte[] jpeg = toJpeg(resize(source));
        UserPhoto photo = photoRepository.findById(user.getId())
                .orElseGet(() -> UserPhoto.builder().userId(user.getId()).build());
        photo.setData(jpeg);
        photo.setContentType("image/jpeg");
        photo.setUpdatedAt(LocalDateTime.now());
        photoRepository.save(photo);

        user.setPhotoVersion(System.currentTimeMillis());
        return userRepository.save(user);
    }
    /* Ré-encode en JPEG : les métadonnées d'origine (position GPS…) disparaissent. */
    private static byte[] toJpeg(BufferedImage img) {
        try (ByteArrayOutputStream bytes = new ByteArrayOutputStream();
             ImageOutputStream out = ImageIO.createImageOutputStream(bytes)) {
            ImageWriter writer = ImageIO.getImageWritersByFormatName("jpeg").next();
            ImageWriteParam param = writer.getDefaultWriteParam();
            param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            param.setCompressionQuality(0.85f);
            writer.setOutput(out);
            writer.write(null, new IIOImage(img, null, null), param);
            writer.dispose();
            out.flush();
            return bytes.toByteArray();
        } catch (IOException e) {
            throw new RuntimeException("Impossible de traiter la photo");
        }
    }
}
