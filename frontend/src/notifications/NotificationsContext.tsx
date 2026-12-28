import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import { api } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { navigationRef } from '../navigation/ref';
import { isPushEnabled, ringLocal, setBadge } from './push';

interface NotificationsState {
  unread: number;
  refresh: () => Promise<void>;
}

const Ctx = createContext<NotificationsState>({ unread: 0, refresh: async () => {} });

const POLL_MS = 20000;

/**
 * Surveille les notifications pendant que l'utilisateur est connecté :
 * - met à jour la pastille de la cloche et de l'icône de l'app ;
 * - si le push serveur n'est pas disponible, fait sonner une notification locale ;
 * - ouvre l'écran Notifications quand on touche une notification.
 */
export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [unread, setUnread] = useState(0);
  const lastSeenId = useRef<number | null>(null);

  const refresh = useCallback(async () => {
    if (!user) return;
    try {
      const list = await api.myNotifications();
      const count = list.filter((n) => !n.isRead).length;
      setUnread(count);
      setBadge(count);

      const maxId = list.reduce((m, n) => Math.max(m, n.id), 0);
      if (lastSeenId.current !== null && !isPushEnabled()) {
        // Nouvelles notifications depuis le dernier passage : on fait sonner
        const fresh = list.filter((n) => n.id > (lastSeenId.current ?? 0) && !n.isRead);
        for (const n of fresh.slice(0, 3)) await ringLocal(n.title, n.message, n.tripId);
      }
      lastSeenId.current = maxId;
    } catch {
      // réseau indisponible : on réessaiera
    }
  }, [user]);

  // Sondage régulier tant que l'app est au premier plan
  useEffect(() => {
    if (!user) {
      setUnread(0);
      setBadge(0);
      lastSeenId.current = null;
      return;
    }
    refresh();
    let timer = setInterval(refresh, POLL_MS);
    const sub = AppState.addEventListener('change', (state) => {
      clearInterval(timer);
      if (state === 'active') {
        refresh();
        timer = setInterval(refresh, POLL_MS);
      }
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [user, refresh]);

  // Push reçu app ouverte : on met la cloche à jour tout de suite
  useEffect(() => {
    const received = Notifications.addNotificationReceivedListener(() => {
      refresh();
    });
    // Toucher une notification : ouvrir l'écran Notifications
    const tapped = Notifications.addNotificationResponseReceivedListener((response) => {
      if (!navigationRef.isReady() || !user) return;
      const tripId = Number(response.notification.request.content.data?.tripId);
      if (tripId) navigationRef.navigate('TripDetail', { tripId });
      else navigationRef.navigate('Notifications');
    });
    return () => {
      received.remove();
      tapped.remove();
    };
  }, [refresh, user]);

  return <Ctx.Provider value={{ unread, refresh }}>{children}</Ctx.Provider>;
}

export function useNotifications() {
  return useContext(Ctx);
}
