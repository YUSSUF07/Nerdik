package com.senride.push;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

/*
 * Envoie une notification push au téléphone via le service gratuit d'Expo.
 * Le téléphone sonne et affiche la notification, même app fermée ou écran verrouillé.
 *
 * Documentation : https://docs.expo.dev/push-notifications/sending-notifications/
 */
@Service
public class ExpoPushService {

    private static final Logger log = LoggerFactory.getLogger(ExpoPushService.class);
    private static final URI EXPO_PUSH_URL = URI.create("https://exp.host/--/api/v2/push/send");

    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    public static boolean isExpoToken(String token) {
        return token != null
                && (token.startsWith("ExponentPushToken[") || token.startsWith("ExpoPushToken["));
    }

    /** Envoi en arrière-plan : ne ralentit jamais la requête de l'utilisateur. */
    public void send(String token, String title, String body, Long tripId) {

        if (!isExpoToken(token)) {
            return;
        }

        String json = "{"
                + "\"to\":" + quote(token) + ","
                + "\"title\":" + quote(title) + ","
                + "\"body\":" + quote(body) + ","
                + "\"sound\":\"default\","
                + "\"priority\":\"high\","
                + "\"channelId\":\"default\","
                + "\"data\":{\"screen\":\"Notifications\",\"tripId\":" + (tripId == null ? "null" : tripId) + "}"
                + "}";

        HttpRequest request = HttpRequest.newBuilder(EXPO_PUSH_URL)
                .timeout(Duration.ofSeconds(15))
                .header("Content-Type", "application/json")
                .header("Accept", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json))
                .build();

        http.sendAsync(request, HttpResponse.BodyHandlers.ofString())
                .thenAccept(res -> {
                    if (res.statusCode() >= 300 || res.body().contains("\"status\":\"error\"")) {
                        log.warn("Push Expo refusé ({}) : {}", res.statusCode(), res.body());
                    }
                })
                .exceptionally(e -> {
                    log.warn("Push Expo impossible : {}", e.getMessage());
                    return null;
                });
    }

    /** Échappe un texte pour l'insérer dans du JSON. */
    private static String quote(String s) {
        if (s == null) return "null";
        StringBuilder b = new StringBuilder("\"");
        for (char c : s.toCharArray()) {
            switch (c) {
                case '"' -> b.append("\\\"");
                case '\\' -> b.append("\\\\");
                case '\n' -> b.append("\\n");
                case '\r' -> b.append("\\r");
                case '\t' -> b.append("\\t");
                default -> {
                    if (c < 0x20) b.append(String.format("\\u%04x", (int) c));
                    else b.append(c);
                }
            }
        }
        return b.append('"').toString();
    }
}
