# Covoiturage Sénégal — application mobile (iOS + Android)

React Native + Expo + TypeScript. Une seule base de code pour iOS et Android.

## Lancer le projet

```bash
cd covoiturage-senegal
npm install
npx expo install --fix      # aligne les versions sur ton SDK Expo
cp .env.example .env        # puis mets l'IP de ton PC (port 8080)
npx expo start
```

Scanne le QR code avec l'app **Expo Go** (Android / iPhone).

> Sur un vrai téléphone, `localhost` ne marche pas : mets l'IP locale de ton PC
> dans `.env` (ex. `EXPO_PUBLIC_API_URL=http://192.168.1.10:8080/api`),
> et le téléphone doit être sur le même Wi-Fi.

## Structure

```
App.tsx                      Point d'entrée (navigation + session)
src/api/client.ts            Requêtes HTTP, token, erreurs
src/api/endpoints.ts         ⚠️ Toutes les routes du backend (fichier à adapter)
src/context/AuthContext.tsx  Connexion / inscription / déconnexion, token sécurisé
src/navigation/              Pile d'auth, onglets, écrans de détail
src/screens/                 Les 17 écrans
src/components/              Champs, boutons, listes, carte de trajet
src/utils/format.ts          Prix FCFA, dates, téléphones +221, villes
src/types.ts                 Modèles (User, Trip, Booking…)
```

## Backend SenRide (Spring Boot)

L'app est branchée sur le backend `senride-backend` (port 8080, préfixe `/api`).
Toutes les routes et les conversions de champs sont dans `src/api/endpoints.ts`.

| Écran | Route |
|---|---|
| Connexion | `POST /api/auth/login` |
| Inscription | `POST /api/auth/register` |
| Session / profil | `GET /api/users/me` |
| Recherche | `GET /api/trips?departure=&destination=` (date et places filtrées dans l'app) |
| Détail | `GET /api/trips/{id}` |
| Publier | `POST /api/trips` (véhicule obligatoire) |
| Mes trajets / Terminer | `GET /api/trips/me`, `PATCH /api/trips/{id}/complete` |
| Réserver | `POST /api/bookings` |
| Mes réservations / Annuler | `GET /api/bookings/me`, `DELETE /api/bookings/{id}` |
| Mes véhicules | `GET /api/vehicles/me`, `POST /api/vehicles` |
| Modifier / annuler un trajet | `PUT /api/trips/{id}`, `PATCH /api/trips/{id}/cancel` |
| Passagers d'un trajet | `GET /api/trips/{id}/bookings` |
| Accepter / refuser | `PATCH /api/bookings/{id}/accept`, `PATCH /api/bookings/{id}/reject` |
| Notifications | `GET /api/notifications/me`, `GET /api/notifications/unread-count`, `PATCH /api/notifications/read-all` |
| Avis | `POST /api/reviews`, `GET /api/reviews/user/{id}` |
| Profil | `PUT /api/users/me`, `PUT /api/users/me/password`, `PUT /api/users/me/push-token` |
| Mot de passe oublié | `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` |

- Téléphone envoyé au format `+221771234567`.
- Dates envoyées en heure locale : `2026-10-28T14:00:00` (LocalDateTime).
- Les erreurs `{ "message": "..." }` du backend s'affichent telles quelles.
- Un `401` déconnecte automatiquement l'utilisateur.

## Notifications qui sonnent (push)

1. `npx expo install expo-notifications expo-device expo-constants`
2. `npm install -g eas-cli` puis `eas login` puis `eas init` (ajoute le projectId dans app.json)
3. À la connexion, l'app demande l'autorisation et envoie son jeton au backend
   (`PUT /api/users/me/push-token`). Le backend envoie ensuite chaque notification
   via le service Expo, avec le son par défaut du téléphone.

Si le push n'est pas disponible (Expo Go sur Android, simulateur), l'app fait sonner
une notification locale quand elle détecte une nouvelle notification (toutes les 20 s,
app ouverte).

## Publier sur les stores

```bash
npm install -g eas-cli
eas login
eas build --platform android   # .aab pour Google Play
eas build --platform ios       # nécessite un compte Apple Developer
```

## Prochaines étapes suggérées

- Brancher un vrai fournisseur SMS (voir `sms/SmsSender.java` dans le backend)
- Paiement Wave / Orange Money
- Mise en ligne du backend (HTTPS)
