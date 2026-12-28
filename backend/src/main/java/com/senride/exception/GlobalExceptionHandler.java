package com.senride.exception;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.servlet.resource.NoResourceFoundException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.Map;

/*
 * Transforme toutes les erreurs en JSON : { "message": "..." }
 * L'application mobile affiche ce message directement à l'utilisateur.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log =
            LoggerFactory.getLogger(GlobalExceptionHandler.class);

    // Doublon en base (téléphone, email, immatriculation déjà utilisés…)
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> handleDuplicate(
            DataIntegrityViolationException ex
    ) {
        log.warn("Contrainte de base de données", ex);
        return error(HttpStatus.CONFLICT, "Cette information est déjà utilisée par un autre compte");
    }

    // Trajet verrouillé trop longtemps (beaucoup de réservations en même temps)
    @ExceptionHandler(PessimisticLockingFailureException.class)
    public ResponseEntity<Map<String, String>> handleLock(
            PessimisticLockingFailureException ex
    ) {
        return error(HttpStatus.CONFLICT, "Trop de demandes en même temps, réessaie dans un instant");
    }

    // Erreurs métier : "Trajet introuvable", "Places insuffisantes", etc.
    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<Map<String, String>> handleRuntime(
            RuntimeException ex
    ) {
        return error(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    // Erreurs de validation (@NotBlank, @Size, @Future...)
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidation(
            MethodArgumentNotValidException ex
    ) {
        FieldError fieldError = ex.getBindingResult().getFieldError();

        String message = fieldError != null
                ? fieldError.getDefaultMessage()
                : "Données invalides";

        return error(HttpStatus.BAD_REQUEST, message);
    }

    // JSON mal formé ou date invalide
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> handleUnreadable(
            HttpMessageNotReadableException ex
    ) {
        return error(HttpStatus.BAD_REQUEST, "Requête invalide");
    }

    // Paramètre manquant (?departure=...) ou id non numérique
    @ExceptionHandler({
            MissingServletRequestParameterException.class,
            MethodArgumentTypeMismatchException.class
    })
    public ResponseEntity<Map<String, String>> handleBadParam(
            Exception ex
    ) {
        return error(HttpStatus.BAD_REQUEST, "Paramètre manquant ou invalide");
    }

    // Route inexistante
    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<Map<String, String>> handleNotFound(
            NoResourceFoundException ex
    ) {
        return error(HttpStatus.NOT_FOUND, "Route introuvable");
    }

    // Mauvaise méthode HTTP (ex : GET au lieu de POST)
    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<Map<String, String>> handleMethod(
            HttpRequestMethodNotSupportedException ex
    ) {
        return error(HttpStatus.METHOD_NOT_ALLOWED, "Méthode non autorisée");
    }

    // Toute autre erreur inattendue
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> handleOther(
            Exception ex
    ) {
        log.error("Erreur inattendue", ex);
        return error(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Erreur interne du serveur"
        );
    }

    private ResponseEntity<Map<String, String>> error(
            HttpStatus status,
            String message
    ) {
        return ResponseEntity
                .status(status)
                .body(Map.of(
                        "message",
                        message != null ? message : "Une erreur est survenue"
                ));
    }
}
