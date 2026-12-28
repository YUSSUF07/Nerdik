package com.senride.sms;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/*
 * Version de test : le SMS est écrit dans les logs au lieu d'être envoyé.
 * Cherche « SMS -> » dans la console d'IntelliJ pour lire le code.
 */
@Service
public class LoggingSmsSender implements SmsSender {

    private static final Logger log = LoggerFactory.getLogger(LoggingSmsSender.class);

    @Override
    public void send(String phone, String message) {
        log.warn("SMS -> {} : {}", phone, message);
    }
}
