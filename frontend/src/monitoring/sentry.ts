// Suivi des plantages avec Sentry (facultatif).
// Actif seulement si EXPO_PUBLIC_SENTRY_DSN est rempli dans .env.
import * as Sentry from '@sentry/react-native';

const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

export const sentryEnabled = Boolean(dsn);

if (dsn) {
  Sentry.init({
    dsn,
    // Pas de données personnelles (IP, cookies…) envoyées à Sentry
    sendDefaultPii: false,
    environment: __DEV__ ? 'development' : 'production',
    tracesSampleRate: 0,
  });
}

/** Associe les erreurs à un identifiant de compte (jamais le nom ni le numéro). */
export function setSentryUser(id: number | null) {
  if (!dsn) return;
  Sentry.setUser(id ? { id: String(id) } : null);
}

export { Sentry };
