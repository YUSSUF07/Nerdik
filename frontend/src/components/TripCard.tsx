import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadow, spacing, type } from '../theme';
import type { Trip } from '../types';
import { photoSource } from '../api/client';
import { formatAmount, formatDay, formatTime, seatsLabel } from '../utils/format';

export function Avatar({
  name,
  size = 44,
  dark,
  photoUrl,
}: {
  name: string;
  size?: number;
  dark?: boolean;
  photoUrl?: string | null;
}) {
  const [failed, setFailed] = React.useState(false);
  const source = photoSource(photoUrl);
  if (source && !failed) {
    return (
      <Image
        source={source}
        onError={() => setFailed(true)}
        style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.input }}
        accessibilityLabel={`Photo de ${name}`}
      />
    );
  }
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: dark ? colors.accent : colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: dark ? colors.primaryDark : colors.primary, fontWeight: '800', fontSize: size * 0.36 }}>
        {initials}
      </Text>
    </View>
  );
}

/** Ligne d'itinéraire verticale : ● Départ  │  ◯ Arrivée */
export function RouteLine({ from, to, big }: { from: string; to: string; big?: boolean }) {
  const cityStyle = big ? styles.cityBig : styles.city;
  return (
    <View style={styles.route}>
      <View style={styles.rail}>
        <View style={[styles.dot, styles.dotFrom]} />
        <View style={styles.line} />
        <View style={[styles.dot, styles.dotTo]} />
      </View>
      <View style={[styles.cities, big && { gap: 22 }]}>
        <Text style={cityStyle} numberOfLines={1}>
          {from}
        </Text>
        <Text style={cityStyle} numberOfLines={1}>
          {to}
        </Text>
      </View>
    </View>
  );
}

/** Carte « billet » : heure + itinéraire + prix, puis un pied libre. */
export function RouteCard({
  departureAt,
  from,
  to,
  amount,
  amountLabel = 'FCFA',
  bottom,
  onPress,
  muted,
}: {
  departureAt: string;
  from: string;
  to: string;
  amount: number;
  amountLabel?: string;
  bottom?: React.ReactNode;
  onPress?: () => void;
  muted?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.card, muted && { opacity: 0.6 }, pressed && { transform: [{ scale: 0.985 }] }]}
    >
      <View style={styles.top}>
        <View style={styles.when}>
          <Text style={styles.time}>{formatTime(departureAt)}</Text>
          <Text style={styles.day}>{formatDay(departureAt)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <RouteLine from={from} to={to} />
        </View>
        <View style={styles.priceBox}>
          <Text style={styles.price}>{formatAmount(amount)}</Text>
          <Text style={styles.currency}>{amountLabel}</Text>
        </View>
      </View>
      {bottom ? (
        <>
          <View style={styles.perforation}>
            <View style={[styles.notch, { left: -spacing.lg - 10 }]} />
            <View style={styles.dash} />
            <View style={[styles.notch, { right: -spacing.lg - 10 }]} />
          </View>
          {bottom}
        </>
      ) : null}
    </Pressable>
  );
}

export function TripCard({ trip, onPress, footer }: { trip: Trip; onPress?: () => void; footer?: React.ReactNode }) {
  return (
    <RouteCard
      departureAt={trip.departureAt}
      from={trip.from}
      to={trip.to}
      amount={trip.price}
      onPress={onPress}
      bottom={
        <View style={styles.bottomRow}>
          <Avatar name={trip.driver.name} size={36} photoUrl={trip.driver.photoUrl} />
          <View style={{ flex: 1 }}>
            <Text style={styles.driver} numberOfLines={1}>
              {trip.driver.name.split(' ')[0]}
              {trip.driver.rating ? (
                <Text style={styles.rating}>
                  {'  '}
                  <Ionicons name="star" size={12} color={colors.accent} /> {trip.driver.rating.toFixed(1)}
                </Text>
              ) : null}
            </Text>
            <Text style={styles.vehicle} numberOfLines={1}>
              {trip.vehicle.brand} {trip.vehicle.model}
            </Text>
          </View>
          {footer ?? (
            <View style={styles.seatsPill}>
              <Ionicons name="person" size={13} color={colors.primary} />
              <Text style={styles.seatsText}>{seatsLabel(trip.seatsAvailable)}</Text>
            </View>
          )}
        </View>
      }
    />
  );
}

export const cardStyles = StyleSheet.create({
  bottomRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    overflow: 'hidden',
    ...shadow.card,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  when: { width: 78 },
  time: { fontSize: 20, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  day: { ...type.small, fontSize: 12, marginTop: 2, fontWeight: '600' },
  route: { flexDirection: 'row', gap: 10 },
  rail: { alignItems: 'center', paddingVertical: 5 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  dotFrom: { backgroundColor: colors.primary },
  dotTo: { borderWidth: 2.5, borderColor: colors.primary, backgroundColor: '#fff' },
  line: { width: 2, flex: 1, minHeight: 14, backgroundColor: colors.border, marginVertical: 3 },
  cities: { flex: 1, justifyContent: 'space-between', gap: 10 },
  city: { fontSize: 16, fontWeight: '700', color: colors.text },
  cityBig: { fontSize: 20, fontWeight: '800', color: colors.text, letterSpacing: -0.3 },
  priceBox: { alignItems: 'flex-end' },
  price: { fontSize: 20, fontWeight: '800', color: colors.primary, letterSpacing: -0.5 },
  currency: { fontSize: 11, fontWeight: '700', color: colors.muted, letterSpacing: 0.5 },
  perforation: { height: 28, justifyContent: 'center' },
  dash: { borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: colors.border },
  notch: { position: 'absolute', width: 20, height: 20, borderRadius: 10, backgroundColor: colors.background },
  bottomRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  driver: { fontSize: 15, fontWeight: '700', color: colors.text },
  rating: { fontSize: 13, fontWeight: '700', color: colors.text },
  vehicle: { ...type.small, marginTop: 1 },
  seatsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    height: 28,
    borderRadius: radius.pill,
  },
  seatsText: { fontSize: 12, fontWeight: '700', color: colors.primary },
});
