import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Chips, EmptyState, ErrorBanner, Loading, SectionLabel } from '../components/ui';
import { TripCard } from '../components/TripCard';
import { api } from '../api/endpoints';
import { errorMessage } from '../api/client';
import { colors, radius, spacing, type } from '../theme';
import { formatDay } from '../utils/format';
import type { Trip } from '../types';
import type { AppStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'Results'>;
type Sort = 'time' | 'price';

export default function ResultsScreen({ route, navigation }: Props) {
  const { search } = route.params;
  const [trips, setTrips] = useState<Trip[] | null>(null);
  const [sort, setSort] = useState<Sort>('time');
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setTrips(await api.searchTrips(search));
    } catch (e) {
      setError(errorMessage(e));
      setTrips((t) => t ?? []);
    }
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  if (trips === null) return <Loading />;

  const byTime = (a: Trip, b: Trip) => a.departureAt.localeCompare(b.departureAt);
  const byPrice = (a: Trip, b: Trip) => a.price - b.price || byTime(a, b);
  const sorter = sort === 'price' ? byPrice : byTime;

  // Le jour demandé d'abord, puis les autres jours (les plus proches en premier)
  const sameDay = trips.filter((t) => t.departureAt.slice(0, 10) === search.date).sort(sorter);
  const otherDays = trips.filter((t) => t.departureAt.slice(0, 10) !== search.date).sort(byTime).slice(0, 10);
  const passengers = `${search.seats} passager${search.seats > 1 ? 's' : ''}`;
  const open = (t: Trip) => navigation.navigate('TripDetail', { tripId: t.id, seats: search.seats });

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
          tintColor={colors.primary}
        />
      }
    >
      <View style={styles.summary}>
        <Text style={styles.route}>
          {search.from} <Ionicons name="arrow-forward" size={16} color={colors.accent} /> {search.to}
        </Text>
        <Text style={styles.meta}>
          {formatDay(`${search.date}T00:00`)} · {passengers}
        </Text>
      </View>

      <ErrorBanner message={error} />

      {sameDay.length > 0 ? (
        <>
          <View style={styles.listHead}>
            <Text style={styles.count}>
              {sameDay.length} trajet{sameDay.length > 1 ? 's' : ''} ce jour
            </Text>
            {sameDay.length > 1 ? (
              <Chips<Sort>
                value={sort}
                onChange={setSort}
                options={[
                  { label: 'Heure', value: 'time', icon: 'time-outline' },
                  { label: 'Prix', value: 'price', icon: 'cash-outline' },
                ]}
              />
            ) : null}
          </View>
          {sameDay.map((t) => (
            <TripCard key={t.id} trip={t} onPress={() => open(t)} />
          ))}
        </>
      ) : error ? null : (
        <EmptyState
          icon="calendar-outline"
          title="Aucun trajet ce jour-là"
          subtitle={
            otherDays.length
              ? 'Mais il y en a d’autres dates, juste en dessous 👇'
              : 'Reviens plus tard : de nouveaux trajets sont publiés chaque jour.'
          }
        />
      )}

      {otherDays.length > 0 ? (
        <>
          <SectionLabel>Autres dates disponibles</SectionLabel>
          {otherDays.map((t) => (
            <TripCard key={t.id} trip={t} onPress={() => open(t)} />
          ))}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  summary: {
    backgroundColor: colors.primaryDark,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  route: { color: '#fff', fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  meta: { color: colors.onDarkMuted, fontSize: 14, marginTop: 4, fontWeight: '500' },
  listHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md, gap: 8 },
  count: { ...type.label, fontSize: 13, marginLeft: 4, flexShrink: 1 },
});
