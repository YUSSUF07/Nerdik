# Mettre le backend SenRide en ligne

L'app iPhone n'accepte que des adresses **HTTPS**. Railway et Render donnent le HTTPS automatiquement.
Les deux savent lire le `Dockerfile` présent dans ce dossier.

## 0. Avant tout

1. Crée un compte sur https://github.com et mets-y ce dossier (dépôt **privé**).
   Le fichier `.env` n'est jamais envoyé (il est dans `.gitignore`) : vérifie qu'il n'apparaît pas sur GitHub.
2. Génère un secret JWT sur ton Mac :
   ```
   openssl rand -base64 48
   ```
   Garde-le de côté. Il sert pour la variable `JWT_SECRET`.

## Option A : Railway (le plus simple, environ 5 $ par mois)

1. https://railway.app → **New Project** → **Deploy from GitHub repo** → choisis le dépôt.
2. Dans le projet : **+ New** → **Database** → **PostgreSQL**.
3. Clique sur le service du backend → **Variables** → ajoute :

   | Variable | Valeur |
   |---|---|
   | `DB_URL` | `jdbc:postgresql://${{Postgres.PGHOST}}:${{Postgres.PGPORT}}/${{Postgres.PGDATABASE}}` |
   | `DB_USERNAME` | `${{Postgres.PGUSER}}` |
   | `DB_PASSWORD` | `${{Postgres.PGPASSWORD}}` |
   | `JWT_SECRET` | le secret généré à l'étape 0 |
   | `SENTRY_DSN` | facultatif, voir plus bas |

4. **Settings** → **Networking** → **Generate Domain**. Tu obtiens une adresse du type
   `https://senride-backend-production.up.railway.app`.
5. **Settings** → **Healthcheck Path** : `/health`.
6. Vérifie dans le navigateur : `https://TON-ADRESSE/health` doit afficher `{"status":"ok"}`.

## Option B : Render

1. https://render.com → **New** → **PostgreSQL** (région Frankfurt, la plus proche de Dakar).
   Note **Hostname**, **Port**, **Database**, **Username** et **Password** (section *Internal*).
2. **New** → **Web Service** → ton dépôt GitHub → Runtime **Docker**, même région.
3. **Environment** :
   - `DB_URL` = `jdbc:postgresql://HOSTNAME:5432/DATABASE`
   - `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET` (comme ci-dessus)
4. **Health Check Path** : `/health`.

L'offre gratuite de Render met le serveur en veille après 15 minutes : la première requête prend ensuite environ 1 minute.
Pour une vraie app, prends une offre payante.

## 1. Brancher l'application mobile

Dans le fichier `.env` de l'app :
```
EXPO_PUBLIC_API_URL=https://TON-ADRESSE/api
```
Puis relance `npx expo start -c`.

## 2. Pages légales

Elles sont servies par le backend :
- `https://TON-ADRESSE/legal/cgu.html`
- `https://TON-ADRESSE/legal/confidentialite.html`
- `https://TON-ADRESSE/legal/suppression-compte.html`

Avant la publication :
- Remplace tous les passages `[ENTRE CROCHETS]` dans `src/main/resources/static/legal/`.
- Fais relire les textes par un juriste.
- Fais la déclaration à la CDP (https://www.cdp.sn), puis mets le numéro de récépissé dans `confidentialite.html`.
  L'hébergeur, Expo et Sentry sont hors du Sénégal : signale ces transferts de données dans la déclaration.

Les fiches App Store et Play Store demandent l'adresse de la politique de confidentialité.
Google Play demande aussi l'adresse de `suppression-compte.html`.

## 3. Suivi des plantages (Sentry, gratuit jusqu'à 5 000 erreurs par mois)

1. https://sentry.io → crée deux projets : **Spring Boot** (backend) et **React Native** (app).
2. Backend : copie le DSN du projet Spring Boot dans la variable `SENTRY_DSN` chez l'hébergeur.
3. App : `npx expo install @sentry/react-native`, puis mets le DSN du projet React Native dans
   `EXPO_PUBLIC_SENTRY_DSN` du `.env` de l'app.

Sans DSN, Sentry reste éteint : rien n'est envoyé.

## 4. Signalements

Les signalements arrivent dans la table `user_reports` (colonne `handled = false` : pas encore traité).
Apple et Google demandent de les traiter rapidement (sous 24 h).
Pour les voir, depuis l'onglet **Data** de Railway ou un outil comme DBeaver :
```sql
select r.id, r.created_at, r.reason, r.details, r.reported_id, u.first_name, u.last_name
from user_reports r join users u on u.id = r.reported_id
where r.handled = false order by r.created_at;
```

### Conducteurs suspendus

Un conducteur est suspendu automatiquement quand un passager répond « Non, ce n'est pas lui »
au départ. Il ne peut plus publier ni démarrer de trajet. Après vérification :
```sql
-- voir les comptes suspendus
select id, first_name, last_name, suspended_at, suspended_reason from users where suspended = true;
-- lever la suspension
update users set suspended = false, suspended_reason = null where id = 123;
-- autoriser un conducteur à changer sa photo verrouillée : supprime-la, il en reprendra une
delete from user_photos where user_id = 123; update users set photo_version = null where id = 123;
```

## 5. Sauvegardes

Railway et Render font des sauvegardes de la base sur leurs offres payantes. Active-les.
