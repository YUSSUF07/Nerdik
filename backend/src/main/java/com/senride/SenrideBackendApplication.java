package com.senride;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.util.TimeZone;

@SpringBootApplication
public class SenrideBackendApplication {

	public static void main(String[] args) {
		// Toutes les dates (LocalDateTime.now(), @Future...) sont à l'heure de Dakar,
		// quel que soit le pays du serveur.
		TimeZone.setDefault(TimeZone.getTimeZone("Africa/Dakar"));
		SpringApplication.run(SenrideBackendApplication.class, args);
	}

}
