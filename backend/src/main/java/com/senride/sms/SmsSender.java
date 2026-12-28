package com.senride.sms;

/*
 * Envoi de SMS.
 *
 * Par défaut, LoggingSmsSender affiche le SMS dans la console d'IntelliJ
 * (pratique pour tester sans payer de SMS).
 *
 * Pour la production, crée une autre classe qui implémente cette interface
 * avec ton fournisseur (Orange SMS API Sénégal, Twilio, etc.),
 * annote-la @Service @Primary, et elle remplacera automatiquement la version console.
 */
public interface SmsSender {

    void send(String phone, String message);
}
