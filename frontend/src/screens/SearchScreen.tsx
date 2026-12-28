import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Chips, DateField, SectionLabel, SelectField, Stepper } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { NotificationBell } from '../components/NotificationBell';
import { CITIES, toApiDate } from '../utils/format';
import { colors, radius, shadow, spacing, type } from '../theme';
import type { AppStackParamList, TabParamList } from '../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Search'>,
  NativeStackScreenProps<AppStackParamList>
>;

const cityOptions = CITIES.map((c) => ({ label: c, value: c }));
const POPULAR: [string, string][] = [
  ['Dakar', 'Thiès'],
  ['Dakar', 'Touba'],
  ['Dakar', 'Saint-Louis'],
  ['Dakar', 'Mbour'],
  ['Thiès', 'Kaolack'],
];

type When = 'today' | 'tomorrow' | 'other';

export default function SearchScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [when, setWhen] = useState<When>('today');
  const [otherDate, setOtherDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d;
  });
  const [seats, setSeats] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  const dateFor = (w: When) => {
    const d = new Date();
    if (w === 'tomorrow') d.setDate(d.getDate() + 1);
    return w === 'other' ? otherDate : d;
  };

  const go = (f: string | null, t: string | null) => {
    if (!f || !t) return setError('Choisis ta ville de départ et ta destination.');
    if (f === t) return setError("La destination doit être différente du départ.");
    setError(null);
    navigation.navigate('Results', { search: { from: f, to: t, date: toApiDate(dateFor(when)), seats } });
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: 130 }} showsVerticalScrollIndicator={false}>
      {/* Bandeau */}
      <View style={[styles.hero, { paddingTop: insets.top + spacing.lg }]}>
        <View style={styles.circle} />
        <View style={styles.heroTop}>
          <Text style={styles.hello}>Bonjour {user?.firstName ?? ''} 👋</Text>
          <NotificationBell dark />
        </View>
        <Text style={styles.heroTitle}>Où allez-vous{'\n'}aujourd'hui ?</Text>
      </View>

      {/* Carte de recherche */}
      <View style={styles.searchCard}>
        <View style={styles.routeBox}>
          <View style={styles.rail}>
            <View style={styles.dotFrom} />
            <View style={styles.railLine} />
            <View style={styles.dotTo} />
          </View>
          <View style={{ flex: 1 }}>
            <SelectField bare label="Départ" placeholder="Ville de départ" value={from} options={cityOptions} onChange={setFrom} />
            <View style={styles.sep} />
            <SelectField bare label="Arrivée" placeholder="Destination" value={to} options={cityOptions} onChange={setTo} />
          </View>
          <Pressable onPress={swap} style={styles.swap} hitSlop={8}>
            <Ionicons name="swap-vertical" size={20} color={colors.primary} />
          </Pressable>
        </View>

        <View style={styles.block}>
          <Text style={styles.blockLabel}>Quand ?</Text>
          <Chips<When>
            value={when}
            onChange={setWhen}
            options={[
              { label: "Aujourd'hui", value: 'today' },
              { label: 'Demain', value: 'tomorrow' },
              { label: 'Autre date', value: 'other', icon: 'calendar-outline' },
            ]}
          />
          {when === 'other' ? (
            <View style={{ marginTop: spacing.md, marginBottom: -spacing.lg }}>
              <DateField label="Date du voyage" value={otherDate} onChange={setOtherDate} minimumDate={new Date()} />
            </View>
          ) : null}
        </View>

        <View style={[styles.block, { borderBottomWidth: 0 }]}>
          <Stepper label="Passagers" value={seats} onChange={setSeats} min={1} max={4} />
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button title="Rechercher" icon="search" onPress={() => go(from, to)} />
      </View>

      {/* Trajets populaires */}
      <View style={{ paddingHorizontal: spacing.lg }}>
        <SectionLabel>Trajets populaires</SectionLabel>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.popular}>
        {POPULAR.map(([f, t]) => (
          <Pressable
            key={f + t}
            style={({ pressed }) => [styles.popCard, pressed && { transform: [{ scale: 0.97 }] }]}
            onPress={() => {
              setFrom(f);
              setTo(t);
              go(f, t);
            }}
          >
            <View style={styles.popIcon}>
              <Ionicons name="navigate" size={16} color={colors.primaryDark} />
            </View>
            <Text style={styles.popFrom}>{f}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons name="arrow-forward" size={14} color={colors.muted} />
              <Text style={styles.popTo}>{t}</Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  hero: {
    backgroundColor: colors.primaryDark,
    paddingHorizontal: spacing.xl,
    paddingBottom: 90,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    overflow: 'hidden',
  },
  circle: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: colors.primary,
    opacity: 0.6,
    top: -90,
    right: -110,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  hello: { color: colors.accent, fontSize: 15, fontWeight: '700' },
  heroTitle: { ...type.display, color: '#fff', fontSize: 34, lineHeight: 40 },
  searchCard: {
    backgroundColor: colors.card,
    marginHorizontal: spacing.lg,
    marginTop: -64,
    borderRadius: radius.xl,
    padding: spacing.lg,
    ...shadow.float,
  },
  routeBox: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingBottom: spacing.sm },
  rail: { alignItems: 'center', alignSelf: 'stretch', paddingVertical: 26 },
  dotFrom: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.primary },
  dotTo: { width: 12, height: 12, borderRadius: 6, borderWidth: 3, borderColor: colors.primary },
  railLine: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 4 },
  sep: { height: 1, backgroundColor: colors.border },
  swap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  block: { paddingVertical: spacing.lg, borderTopWidth: 1, borderColor: colors.border },
  blockLabel: { ...type.heading, marginBottom: spacing.md },
  error: { color: colors.red, fontSize: 14, fontWeight: '500', marginTop: spacing.sm },
  popular: { paddingHorizontal: spacing.lg, paddingVertical: 8, gap: spacing.md },
  popCard: {
    width: 140,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    ...shadow.card,
  },
  popIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  popFrom: { fontSize: 16, fontWeight: '800', color: colors.text },
  popTo: { fontSize: 15, fontWeight: '600', color: colors.muted },
});
