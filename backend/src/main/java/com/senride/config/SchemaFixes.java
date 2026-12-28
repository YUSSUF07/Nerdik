package com.senride.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/*
 * Petites corrections de la base au démarrage.
 *
 * Hibernate a créé une règle qui n'accepte que les anciens statuts de trajet
 * (ACTIVE, FULL, COMPLETED, CANCELLED). Avec ddl-auto=update, il ne la met pas
 * à jour : le nouveau statut IN_PROGRESS serait refusé. On retire donc cette règle.
 */
@Component
public class SchemaFixes implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(SchemaFixes.class);

    private final JdbcTemplate jdbc;

    public SchemaFixes(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            jdbc.execute("ALTER TABLE trips DROP CONSTRAINT IF EXISTS trips_status_check");
        } catch (Exception e) {
            log.warn("Correction de la table trips impossible : {}", e.getMessage());
        }
    }
}
