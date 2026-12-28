import React, { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Badge, EmptyState, ErrorBanner, Loading } from '../components/ui';
import { RouteCard, cardStyles } from '../components/TripCard';
import { api } from '../api/endpoints';
import { errorMessage } from '../api/client';
import { colors, spacing, type } from '../theme';
import type { Trip, TripStatus } from '../types';
import type { AppStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'MyTrips'>;

const STATUS: Record<TripStatus, { label: string; color: string; bg: string }> = {
  ACTIVE: { label: 'En ligne', color: colors.primary, bg: colors.primarySoft },
  FULL: { label: 'Complet', color: colors.orange, bg: colors.orangeSoft },
  IN_PROGRESS: { label: 'En cours', color: colors.primaryDark, bg: colors.accent },
  COMPLETED: { label: 'Terminé', color: colors.muted, bg: colors.input },
  CANCELLED: { label: 'Annulé', color: colors.red, bg: colors.redSoft },
};

export default function MyTripsScreen({ navigation }: Props) {
  const [trips, setTrips] = useState<Trip[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const list = await api.myTrips();
      setTrips(list.sort((a, b) => b.departureAt.localeCompare(a.departureAt)));
    } catch (e) {
      setError(errorMessage(e));
      setTrips((t) => t ?? []);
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

  const complete = (t: Trip) => {
    Alert.alert('Terminer ce trajet ?', `${t.from} → ${t.to}\nLes passagers pourront ensuite te laisser un avis.`, [
      { text: 'Non', style: 'cancel' },
      {
        text: 'Oui, terminer',
        onPress: async () => {
          try {
            await api.completeTrip(t.id);
            load();
          } catch (e) {
            Alert.alert('Erreur', errorMessage(e));
          }
        },
      },
    ]);
  };

  if (trips === null) return <Loading />;

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40, flexGrow: 1 }}
      data={trips}
      keyExtractor={(t) => String(t.id)}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
      ListHeaderComponent={<ErrorBanner message={error} />}
      ListEmptyComponent={
        error ? null : (
          <EmptyState icon="map-outline" title="Aucun trajet publié" subtitle="Publie ton premier trajet depuis l'onglet « Publier »." />
        )
      }
      renderItem={({ item }) => {
        const s = STATUS[item.status] ?? STATUS.ACTIVE;
        // Avant le départ, on ouvre le trajet pour appuyer sur « Démarrer »
        const canComplete = item.status === 'IN_PROGRESS';
        return (
          <RouteCard
            departureAt={item.departureAt}
            from={item.from}
            to={item.to}
            amount={item.price}
            amountLabel="FCFA / PLACE"
            muted={item.status === 'CANCELLED'}
            onPress={() => navigation.navigate('TripDetail', { tripId: item.id })}
            bottom={
              <View style={cardStyles.bottomRow}>
                <Badge label={s.label} color={s.color} bg={s.bg} />
                <Text style={[type.small, { flex: 1, fontWeight: '600' }]}>
                  {item.seatsAvailable} libre{item.seatsAvailable > 1 ? 's' : ''}
                </Text>
                {canComplete ? (
                  <Pressable onPress={() => complete(item)} hitSlop={8} style={styles.action}>
                    <Text style={styles.actionText}>Terminer</Text>
                  </Pressable>
                ) : null}
              </View>
            }
          />
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  action: { paddingHorizontal: 12, height: 30, borderRadius: 15, backgroundColor: colors.primary, justifyContent: 'center' },
  actionText: { color: '#fff', fontWeight: '700', fontSize: 13 },
});
