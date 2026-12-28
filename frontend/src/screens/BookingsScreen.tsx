import React, { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Badge, Chips, EmptyState, ErrorBanner, Loading, ScreenTitle } from '../components/ui';
import { Avatar, RouteCard, cardStyles } from '../components/TripCard';
import { ContactButtons } from '../components/ContactButtons';
import { NotificationBell } from '../components/NotificationBell';
import { api } from '../api/endpoints';
import { errorMessage } from '../api/client';
import { colors, spacing, type } from '../theme';
import { seatsLabel } from '../utils/format';
import type { Booking } from '../types';
import { BOOKING_STATUS } from '../utils/status';
import type { AppStackParamList, TabParamList } from '../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Bookings'>,
  NativeStackScreenProps<AppStackParamList>
>;


type Filter = 'upcoming' | 'past';

export default function BookingsScreen({ navigation }: Props) {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [filter, setFilter] = useState<Filter>('upcoming');
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setBookings(await api.myBookings());
    } catch (e) {
      setError(errorMessage(e));
      setBookings((b) => b ?? []);
    }
  }, []);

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

  const cancel = (b: Booking) => {
    Alert.alert('Annuler la réservation ?', `${b.from} → ${b.to}`, [
      { text: 'Non', style: 'cancel' },
      {
        text: 'Oui, annuler',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.cancelBooking(b.id);
            load();
          } catch (e) {
            Alert.alert('Erreur', errorMessage(e));
          }
        },
      },
    ]);
  };

  if (bookings === null) return <Loading />;

  const isActive = (b: Booking) => b.status === 'CONFIRMED' || b.status === 'PENDING';
  const inProgress = (b: Booking) => b.tripStatus === 'IN_PROGRESS';
  const upcoming = bookings.filter(isActive).sort((a, b) => a.departureAt.localeCompare(b.departureAt));
  const past = bookings.filter((b) => !isActive(b)).sort((a, b) => b.departureAt.localeCompare(a.departureAt));
  const data = filter === 'upcoming' ? upcoming : past;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenTitle subtitle="Voyages" title="Réservations" right={<NotificationBell />} />
      <FlatList
        contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.sm, paddingBottom: 130, flexGrow: 1 }}
        data={data}
        keyExtractor={(b) => String(b.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
        ListHeaderComponent={
          <View style={{ marginBottom: spacing.lg }}>
            <ErrorBanner message={error} />
            <Chips<Filter>
              value={filter}
              onChange={setFilter}
              options={[
                { label: `À venir (${upcoming.length})`, value: 'upcoming' },
                { label: `Historique (${past.length})`, value: 'past' },
              ]}
            />
          </View>
        }
        ListEmptyComponent={
          error ? null : filter === 'upcoming' ? (
            <EmptyState icon="ticket-outline" title="Aucun voyage prévu" subtitle="Réserve une place depuis l'onglet Trajets." />
          ) : (
            <EmptyState icon="time-outline" title="Pas encore d'historique" subtitle="Tes trajets passés et annulés apparaîtront ici." />
          )
        }
        renderItem={({ item }) => {
          const s = BOOKING_STATUS[item.status] ?? BOOKING_STATUS.PENDING;
          return (
            <RouteCard
              departureAt={item.departureAt}
              from={item.from}
              to={item.to}
              amount={item.totalPrice}
              amountLabel="FCFA TOTAL"
              muted={item.status === 'CANCELLED'}
              onPress={() => navigation.navigate('TripDetail', { tripId: item.tripId })}
              bottom={
                <View style={{ gap: spacing.md }}>
                  {inProgress(item) && item.status === 'CONFIRMED' && item.identityConfirmed == null ? (
                    <View style={[styles.pendingInfo, { backgroundColor: colors.accent }]}>
                      <Ionicons name="shield-checkmark" size={16} color={colors.primaryDark} />
                      <Text style={[styles.pendingText, { color: colors.primaryDark }]}>
                        Trajet démarré : touche ici pour vérifier ton conducteur
                      </Text>
                    </View>
                  ) : null}
                  {item.status === 'PENDING' ? (
                    <View style={styles.pendingInfo}>
                      <Ionicons name="hourglass-outline" size={16} color={colors.orange} />
                      <Text style={styles.pendingText}>En attente de la réponse de {item.driverName?.split(' ')[0] ?? 'du conducteur'}</Text>
                    </View>
                  ) : null}
                  {isActive(item) && item.driverPhone ? (
                    <View style={cardStyles.bottomRow}>
                      <Avatar name={item.driverName ?? '?'} size={36} photoUrl={item.driverPhotoUrl} />
                      <View style={{ flex: 1 }}>
                        <Text style={type.small}>Conducteur</Text>
                        <Text style={styles.driver} numberOfLines={1}>
                          {item.driverName}
                        </Text>
                      </View>
                      <ContactButtons
                        phone={item.driverPhone}
                        message={`Bonjour, j'ai réservé ${seatsLabel(item.seats)} pour ${item.from} → ${item.to}.`}
                      />
                    </View>
                  ) : null}
                  <View style={cardStyles.bottomRow}>
                    {inProgress(item) && item.status === 'CONFIRMED' ? (
                      <Badge label="En cours" color={colors.primaryDark} bg={colors.accent} />
                    ) : (
                      <Badge label={s.label} color={s.color} bg={s.bg} />
                    )}
                    <Text style={[type.small, { flex: 1, fontWeight: '600' }]}>{seatsLabel(item.seats)}</Text>
                    {isActive(item) && !inProgress(item) ? (
                      <Pressable onPress={() => cancel(item)} hitSlop={8} style={styles.cancel}>
                        <Text style={styles.cancelText}>Annuler</Text>
                      </Pressable>
                    ) : null}
                    {item.status === 'COMPLETED' && !item.reviewed && item.driverId ? (
                      <Pressable
                        onPress={() =>
                          navigation.navigate('Review', {
                            tripId: item.tripId,
                            reviewedUserId: item.driverId as number,
                            name: item.driverName ?? 'Conducteur',
                            subtitle: `Conducteur · ${item.from} → ${item.to}`,
                          })
                        }
                        hitSlop={8}
                        style={styles.rate}
                      >
                        <Ionicons name="star" size={13} color={colors.primaryDark} />
                        <Text style={styles.rateText}>Noter</Text>
                      </Pressable>
                    ) : null}
                    {item.status === 'COMPLETED' && item.reviewed ? (
                      <Text style={[type.small, { fontWeight: '600' }]}>Avis envoyé ✓</Text>
                    ) : null}
                  </View>
                </View>
              }
            />
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  cancel: { paddingHorizontal: 12, height: 30, borderRadius: 15, backgroundColor: colors.redSoft, justifyContent: 'center' },
  driver: { fontSize: 15, fontWeight: '700', color: colors.text },
  rate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.accent,
  },
  rateText: { color: colors.primaryDark, fontWeight: '800', fontSize: 13 },
  pendingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.orangeSoft,
    borderRadius: 10,
    padding: 10,
  },
  pendingText: { color: colors.orange, fontWeight: '600', fontSize: 13, flex: 1 },
  cancelText: { color: colors.red, fontWeight: '700', fontSize: 13 },
});
