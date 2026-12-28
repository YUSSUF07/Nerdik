import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../navigation/types';
import { EmptyState, ErrorBanner, Loading } from '../components/ui';
import { api } from '../api/endpoints';
import { errorMessage } from '../api/client';
import { colors, radius, shadow, spacing, type } from '../theme';
import { parseLocalDate } from '../utils/format';
import type { AppNotification } from '../types';
import { useNotifications } from '../notifications/NotificationsContext';

type IconName = keyof typeof Ionicons.glyphMap;

/** Choisit une icône et une couleur selon le titre de la notification */
function look(title: string): { icon: IconName; color: string; bg: string; action: string } {
  const t = title.toLowerCase();
  if (t.includes('demande de réservation')) return { icon: 'hand-left', color: colors.orange, bg: colors.orangeSoft, action: 'Accepter ou refuser' };
  if (t.includes('refus')) return { icon: 'close-circle', color: colors.red, bg: colors.redSoft, action: 'Voir le trajet' };
  if (t.includes('annul')) return { icon: 'close-circle', color: colors.red, bg: colors.redSoft, action: 'Voir le trajet' };
  if (t.includes('nouvelle')) return { icon: 'person-add', color: colors.primary, bg: colors.primarySoft, action: 'Voir les passagers' };
  if (t.includes('confirm') || t.includes('accept')) return { icon: 'checkmark-circle', color: colors.primary, bg: colors.primarySoft, action: 'Voir le trajet' };
  if (t.includes('termin')) return { icon: 'flag', color: colors.orange, bg: colors.orangeSoft, action: 'Voir le trajet' };
  if (t.includes('modifi')) return { icon: 'create', color: colors.primary, bg: colors.primarySoft, action: 'Voir les changements' };
  return { icon: 'notifications', color: colors.primary, bg: colors.primarySoft, action: 'Voir le trajet' };
}

/** "à l'instant", "il y a 5 min", "il y a 2 h", "hier", "12/10" */
function ago(iso: string): string {
  const d = parseLocalDate(iso);
  const s = Math.max(0, (Date.now() - d.getTime()) / 1000);
  if (s < 60) return "à l'instant";
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  if (s < 172800) return 'hier';
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

type Props = NativeStackScreenProps<AppStackParamList, 'Notifications'>;

export default function NotificationsScreen({ navigation }: Props) {
  const { refresh: refreshBadge } = useNotifications();
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const list = await api.myNotifications();
      setItems(list);
      // On garde l'affichage « non lu » le temps de la visite, puis on marque tout comme lu
      if (list.some((n) => !n.isRead)) {
        api
          .markAllNotificationsRead()
          .then(refreshBadge)
          .catch(() => {});
      }
    } catch (e) {
      setError(errorMessage(e));
      setItems((i) => i ?? []);
    }
  }, [refreshBadge]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  if (items === null) return <Loading />;

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40, flexGrow: 1 }}
      data={items}
      keyExtractor={(n) => String(n.id)}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
      ListHeaderComponent={<ErrorBanner message={error} />}
      ListEmptyComponent={
        error ? null : (
          <EmptyState
            icon="notifications-outline"
            title="Aucune notification"
            subtitle="Tu seras prévenu ici quand quelqu'un réserve ou annule une place sur ton trajet."
          />
        )
      }
      renderItem={({ item }) => {
        const l = look(item.title);
        const open = item.tripId ? () => navigation.navigate('TripDetail', { tripId: item.tripId as number }) : undefined;
        return (
          <Pressable
            onPress={open}
            disabled={!open}
            style={({ pressed }) => [styles.card, !item.isRead && styles.unread, pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] }]}
          >
            <View style={[styles.icon, { backgroundColor: l.bg }]}>
              <Ionicons name={l.icon} size={20} color={l.color} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.head}>
                <Text style={styles.title} numberOfLines={2}>
                  {item.title}
                </Text>
                <Text style={styles.time}>{ago(item.createdAt)}</Text>
              </View>
              <Text style={styles.message}>{item.message}</Text>
              {open ? (
                <View style={styles.link}>
                  <Text style={styles.linkText}>{l.action}</Text>
                  <Ionicons name="chevron-forward" size={14} color={colors.primary} />
                </View>
              ) : null}
            </View>
            {!item.isRead ? <View style={styles.dot} /> : null}
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow.card,
  },
  unread: { borderWidth: 1.5, borderColor: colors.primary },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { ...type.heading, fontSize: 16, flex: 1 },
  time: { ...type.small, fontSize: 12 },
  message: { fontSize: 14, color: colors.muted, marginTop: 4, lineHeight: 20 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 8 },
  linkText: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.red, marginTop: 4 },
});
