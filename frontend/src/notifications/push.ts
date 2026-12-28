// Notifications push : le téléphone sonne même quand l'app est fermée.
//
// Fonctionnement :
// 1. À la connexion, on demande la permission et on récupère le « jeton Expo » du téléphone.
// 2. On l'envoie au backend (PUT /api/users/me/push-token).
// 3. À chaque réservation / annulation…, le backend envoie la notification via Expo,
//    avec le son par défaut du téléphone.

import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { api } from '../api/endpoints';

// Afficher ET faire sonner les notifications même quand l'app est ouverte
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

let pushEnabled = false;

/** true si le téléphone reçoit les vraies notifications push du serveur */
export function isPushEnabled() {
  return pushEnabled;
}

/** Canal Android avec son et vibration (obligatoire sur Android 8+) */
async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('default', {
    name: 'Réservations et trajets',
    importance: Notifications.AndroidImportance.MAX,
    sound: 'default',
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#FFC629',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
}

/** Demande la permission, récupère le jeton et l'envoie au backend. */
export async function registerForPush(): Promise<void> {
  pushEnabled = false;
  try {
    await ensureAndroidChannel();

    const current = await Notifications.getPermissionsAsync();
    let granted = current.granted;
    if (!granted && current.canAskAgain) {
      const asked = await Notifications.requestPermissionsAsync({
        ios: { allowAlert: true, allowSound: true, allowBadge: true },
      });
      granted = asked.granted;
    }
    if (!granted) return;

    // Les simulateurs ne reçoivent pas de push : on garde le son local (voir watcher)
    if (!Device.isDevice) return;

    const projectId =
      (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ??
      Constants.easConfig?.projectId;
    if (!projectId) {
      console.warn('[push] Pas de projectId EAS : lance « eas init » dans le dossier du projet.');
      return;
    }

    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await api.setPushToken(token);
    pushEnabled = true;
  } catch (e) {
    // Ex. : Expo Go sur Android ne reçoit plus les push. On garde le son local.
    console.warn('[push] Notifications push indisponibles :', e);
  }
}

/** À la déconnexion : ce téléphone ne doit plus recevoir les notifications du compte. */
export async function unregisterForPush(): Promise<void> {
  if (!pushEnabled) return;
  pushEnabled = false;
  try {
    await api.setPushToken(null);
  } catch {
    // pas grave
  }
}

/**
 * Notification locale avec son : utilisée quand le push serveur n'est pas disponible
 * (Expo Go sur Android, simulateur…). Ne sonne que si l'app tourne.
 */
export async function ringLocal(title: string, body: string, tripId?: number | null) {
  try {
    await ensureAndroidChannel();
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: 'default', data: { screen: 'Notifications', tripId: tripId ?? null } },
      trigger: null,
    });
  } catch {
    // ignoré
  }
}

export function setBadge(count: number) {
  Notifications.setBadgeCountAsync(count).catch(() => {});
}
