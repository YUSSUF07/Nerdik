package com.senride.security;

import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/*
 * Protection contre la force brute (quelqu'un qui essaie des mots de passe en boucle).
 *
 * On compte les échecs par numéro de téléphone ET par adresse IP :
 *  - 5 échecs en 15 minutes sur un numéro  -> ce numéro est bloqué 15 minutes
 *  - 20 échecs en 15 minutes depuis une IP -> cette IP est bloquée 15 minutes
 *
 * Mémoire du serveur uniquement : suffisant pour un seul serveur.
 */
@Service
public class LoginAttemptService {

    private static final Duration WINDOW = Duration.ofMinutes(15);

    private final Map<String, Deque<Instant>> failures = new ConcurrentHashMap<>();

    /** Lève une erreur si la clé a trop d'échecs récents. */
    public void check(String key, int maxFailures) {
        Deque<Instant> list = failures.get(key);
        if (list == null) return;
        synchronized (list) {
            prune(list);
            if (list.size() >= maxFailures) {
                long minutes = Math.max(1,
                        Duration.between(Instant.now(), list.peekFirst().plus(WINDOW)).toMinutes() + 1);
                throw new RuntimeException(
                        "Trop de tentatives. Réessaie dans " + minutes + " minute" + (minutes > 1 ? "s" : "") + "."
                );
            }
        }
    }

    public void recordFailure(String key) {
        Deque<Instant> list = failures.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (list) {
            prune(list);
            list.addLast(Instant.now());
        }
    }

    public void reset(String key) {
        failures.remove(key);
    }

    private static void prune(Deque<Instant> list) {
        Instant limit = Instant.now().minus(WINDOW);
        while (!list.isEmpty() && list.peekFirst().isBefore(limit)) {
            list.pollFirst();
        }
    }
}
