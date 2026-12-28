import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { EmptyState, ErrorBanner, Loading } from '../components/ui';
import { Avatar } from '../components/TripCard';
import { Stars } from '../components/Stars';
import { api } from '../api/endpoints';
import { errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { colors, radius, shadow, spacing, type } from '../theme';
import { formatDay } from '../utils/format';
import type { Review } from '../types';

export default function MyReviewsScreen() {
  const { user, refreshUser } = useAuth();
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setError(null);
    try {
      const list = await api.userReviews(user.id);
      setReviews(list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      refreshUser().catch(() => {});
    } catch (e) {
      setError(errorMessage(e));
      setReviews((r) => r ?? []);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (reviews === null) return <Loading />;

  const avg = reviews.length ? reviews.reduce((n, r) => n + r.rating, 0) / reviews.length : 0;
  const dist = [5, 4, 3, 2, 1].map((s) => ({ s, n: reviews.filter((r) => r.rating === s).length }));

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40, flexGrow: 1 }}
      data={reviews}
      keyExtractor={(r) => String(r.id)}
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
      ListHeaderComponent={
        <View>
          <ErrorBanner message={error} />
          {reviews.length > 0 ? (
            <View style={styles.summary}>
              <View style={{ alignItems: 'center', width: 110 }}>
                <Text style={styles.avg}>{avg.toFixed(1)}</Text>
                <Stars value={avg} size={16} />
                <Text style={styles.count}>
                  {reviews.length} avis
                </Text>
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                {dist.map(({ s, n }) => (
                  <View key={s} style={styles.distRow}>
                    <Text style={styles.distLabel}>{s}</Text>
                    <View style={styles.bar}>
                      <View style={[styles.barFill, { width: `${(n / reviews.length) * 100}%` }]} />
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        error ? null : (
          <EmptyState
            icon="star-outline"
            title="Pas encore d'avis"
            subtitle="Après chaque trajet terminé, tes passagers ou ton conducteur pourront te noter."
          />
        )
      }
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Avatar name={item.reviewerName} size={40} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.reviewerName}</Text>
              <Text style={type.small}>{formatDay(item.createdAt)}</Text>
            </View>
            <Stars value={item.rating} />
          </View>
          {item.comment ? <Text style={styles.comment}>{item.comment}</Text> : null}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  summary: {
    flexDirection: 'row',
    gap: spacing.lg,
    alignItems: 'center',
    backgroundColor: colors.primaryDark,
    borderRadius: radius.xl,
    padding: spacing.xl,
    marginBottom: spacing.lg,
  },
  avg: { color: '#fff', fontSize: 44, fontWeight: '800', letterSpacing: -1 },
  count: { color: colors.onDarkMuted, marginTop: 6, fontWeight: '600' },
  distRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  distLabel: { color: colors.onDarkMuted, width: 12, fontWeight: '700', fontSize: 12 },
  bar: { flex: 1, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.15)', overflow: 'hidden' },
  barFill: { height: 6, backgroundColor: colors.accent },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md, ...shadow.card },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  comment: { marginTop: spacing.md, fontSize: 15, lineHeight: 21, color: colors.text },
});
