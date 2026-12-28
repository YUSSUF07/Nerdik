import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Badge, Button, Card, ErrorBanner, Loading, Screen, SectionLabel, Stepper } from '../components/ui';
import { Avatar, RouteLine } from '../components/TripCard';
import { ContactButtons } from '../components/ContactButtons';
import { UserActions } from '../components/UserActions';
import { DriverCheckCard, DriverCheckDone } from '../components/DriverCheckCard';
import { BOOKING_STATUS } from '../utils/status';
import { api } from '../api/endpoints';
import { errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { colors, radius, shadow, spacing, type } from '../theme';
import { formatAmount, formatDay, formatPhone, formatPrice, formatTime, seatsLabel } from '../utils/format';
import type { Booking, PassengerBooking, Trip } from '../types';
import type { AppStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'TripDetail'>;

function Tile({ icon, value, label }: { icon: keyof typeof Ionicons.glyphMap; value: string; label: string }) {
  return (
    <View style={styles.tile}>
      <Ionicons name={icon} size={20} color={colors.primary} />
      <Text style={styles.tileValue} numberOfLines={1}>
        {value}
      </Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

export default function TripDetailScreen({ route, navigation }: Props) {
  const { tripId } = route.params;
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [seats, setSeats] = useState(route.params.seats ?? 1);
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState(false);
  const [passengers, setPassengers] = useState<PassengerBooking[] | null>(null);
  // Ma réservation sur ce trajet (si je suis passager)
  const [myBooking, setMyBooking] = useState<Booking | null>(null);

  const [acting, setActing] = useState(false);

  const loadPassengers = useCallback(
    (t: Trip) => {
      if (!user) return;
      if (t.driver.id !== user.id) {
        api
          .myBookings()
          .then((list) => {
            const mine = list
              .filter((b) => b.tripId === t.id && (b.status === 'CONFIRMED' || b.status === 'COMPLETED'))
              .sort((a, b) => b.id - a.id)[0];
            setMyBooking(mine ?? null);
          })
          .catch(() => {});
        return;
      }
      api
        .tripBookings(t.id)
        .then(setPassengers)
        .catch((e) => setError(errorMessage(e)));
    },
    [user]
  );

  const load = useCallback(() => {
    api
      .getTrip(tripId)
      .then((t) => {
        setTrip(t);
        setSeats((s) => Math.max(1, Math.min(s, t.seatsAvailable)));
        loadPassengers(t);
      })
      .catch((e) => setError(errorMessage(e)));
  }, [tripId, loadPassengers]);

  // Recharge à chaque retour sur l'écran (ex. après une modification ou un avis)
  useFocusEffect(load);

  if (!trip && !error) return <Loading />;
  if (!trip) {
    return (
      <Screen>
        <ErrorBanner message={error} />
      </Screen>
    );
  }

  const firstName = trip.driver.name.split(' ')[0];
  const isMine = user?.id === trip.driver.id;
  const canBook = trip.status === 'ACTIVE' && trip.seatsAvailable > 0 && !isMine;
  const total = trip.price * seats;
  const activePassengers = (passengers ?? []).filter((p) => p.status !== 'CANCELLED');
  const bookedSeats = activePassengers.reduce((n, p) => n + p.seatsBooked, 0);

  let blocked: string | null = null;
  if (isMine) blocked = "C'est ton trajet";
  else if (trip.status === 'FULL' || trip.seatsAvailable <= 0) blocked = 'Ce trajet est complet';
  else if (trip.status === 'IN_PROGRESS') blocked = 'Trajet en cours';
  else if (trip.status === 'COMPLETED') blocked = 'Ce trajet est terminé';
  else if (trip.status === 'CANCELLED') blocked = 'Ce trajet a été annulé';

  const book = () => {
    const intro = trip.autoAccept ? '' : '\n\nLe conducteur doit accepter ta demande.';
    Alert.alert(trip.autoAccept ? 'Confirmer la réservation' : 'Envoyer la demande', `${seatsLabel(seats)} · ${trip.from} → ${trip.to}\nTotal : ${formatPrice(total)}${intro}`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Réserver',
        onPress: async () => {
          setBooking(true);
          setError(null);
          try {
            await api.bookTrip(trip.id, seats);
            if (trip.autoAccept) {
              Alert.alert('Place réservée ✅', 'Bon voyage ! Retrouve ta réservation dans l’onglet Réservations.');
            } else {
              Alert.alert('Demande envoyée 📨', 'Tu recevras une notification dès que le conducteur aura répondu.');
            }
            navigation.navigate('Tabs', { screen: 'Bookings' });
          } catch (e) {
            setError(errorMessage(e));
          } finally {
            setBooking(false);
          }
        },
      },
    ]);
  };

  const run = async (fn: () => Promise<unknown>, done?: string) => {
    setActing(true);
    setError(null);
    try {
      await fn();
      if (done) Alert.alert(done);
      load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setActing(false);
    }
  };

  const cancelTrip = () =>
    Alert.alert(
      'Annuler ce trajet ?',
      activePassengers.length
        ? `${activePassengers.length} passager(s) seront prévenus et leur réservation annulée.`
        : 'Le trajet ne sera plus visible.',
      [
        { text: 'Non', style: 'cancel' },
        { text: 'Oui, annuler', style: 'destructive', onPress: () => run(() => api.cancelTrip(trip.id), 'Trajet annulé') },
      ]
    );

  const completeTrip = () =>
    Alert.alert('Terminer ce trajet ?', 'Les passagers pourront ensuite te laisser un avis.', [
      { text: 'Pas encore', style: 'cancel' },
      { text: 'Oui, terminé', onPress: () => run(() => api.completeTrip(trip.id), 'Trajet terminé 🎉') },
    ]);

  const confirmedCount = activePassengers.filter((p) => p.status === 'CONFIRMED').length;

  const startTrip = () =>
    Alert.alert(
      'Démarrer le trajet ?',
      confirmedCount
        ? `Tes ${confirmedCount} passager${confirmedCount > 1 ? 's' : ''} vont recevoir une notification avec ta photo pour vérifier que c'est bien toi au volant.`
        : 'Appuie au moment de partir.',
      [
        { text: 'Pas encore', style: 'cancel' },
        { text: 'Démarrer', onPress: () => run(() => api.startTrip(trip.id), 'Bonne route ! 🚗') },
      ]
    );

  const accept = (p: PassengerBooking) => run(() => api.acceptBooking(p.id));
  const reject = (p: PassengerBooking) =>
    Alert.alert(`Refuser ${p.passengerName.split(' ')[0]} ?`, 'Ses places seront libérées et il sera prévenu.', [
      { text: 'Non', style: 'cancel' },
      { text: 'Refuser', style: 'destructive', onPress: () => run(() => api.rejectBooking(p.id)) },
    ]);

  const ownerCanEdit = isMine && (trip.status === 'ACTIVE' || trip.status === 'FULL');
  const ownerInProgress = isMine && trip.status === 'IN_PROGRESS';
  const showCheck = !!myBooking && !!trip.startedAt && (trip.status === 'IN_PROGRESS' || trip.status === 'COMPLETED');
  const carLine = [myBooking?.vehicle?.brand ?? trip.vehicle.brand, myBooking?.vehicle?.model ?? trip.vehicle.model, myBooking?.vehicle?.color ?? trip.vehicle.color]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 240 }} showsVerticalScrollIndicator={false}>
        <ErrorBanner message={error} />

        {/* Passager : « C'est bien lui au volant ? » une fois le trajet démarré */}
        {showCheck && myBooking ? (
          myBooking.identityConfirmed == null ? (
            <DriverCheckCard booking={myBooking} onAnswered={setMyBooking} />
          ) : (
            <DriverCheckDone confirmed={myBooking.identityConfirmed} />
          )
        ) : null}

        {trip.status === 'IN_PROGRESS' ? (
          <View style={styles.statusBanner}>
            <Ionicons name="navigate" size={18} color={colors.primary} />
            <Text style={styles.statusText}>Trajet en cours</Text>
          </View>
        ) : null}

        {trip.status === 'CANCELLED' || trip.status === 'COMPLETED' ? (
          <View style={[styles.statusBanner, trip.status === 'CANCELLED' ? { backgroundColor: colors.redSoft } : null]}>
            <Ionicons
              name={trip.status === 'CANCELLED' ? 'close-circle' : 'flag'}
              size={18}
              color={trip.status === 'CANCELLED' ? colors.red : colors.primary}
            />
            <Text style={[styles.statusText, trip.status === 'CANCELLED' ? { color: colors.red } : null]}>
              {trip.status === 'CANCELLED' ? 'Trajet annulé' : 'Trajet terminé'}
            </Text>
          </View>
        ) : null}

        {/* Itinéraire */}
        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.dayPill}>
              <Ionicons name="calendar" size={13} color={colors.primaryDark} />
              <Text style={styles.dayText}>{formatDay(trip.departureAt)}</Text>
            </View>
            <Text style={styles.heroTime}>{formatTime(trip.departureAt)}</Text>
          </View>
          <View style={styles.heroRoute}>
            <RouteLine from={trip.from} to={trip.to} big />
          </View>
        </View>

        {/* Chiffres clés */}
        <View style={styles.tiles}>
          <Tile icon="cash-outline" value={formatAmount(trip.price)} label="FCFA / place" />
          <Tile icon="people-outline" value={String(trip.seatsAvailable)} label={`place${trip.seatsAvailable > 1 ? 's' : ''} libre${trip.seatsAvailable > 1 ? 's' : ''}`} />
          <Tile icon="car-outline" value={trip.vehicle.brand} label={trip.vehicle.model} />
        </View>

        {/* Conducteur */}
        <Card>
          <View style={styles.driverRow}>
            <Avatar name={trip.driver.name} size={56} photoUrl={trip.driver.photoUrl} />
            <View style={{ flex: 1 }}>
              <Text style={type.small}>Conducteur</Text>
              <Text style={styles.driverName}>{firstName}</Text>
            </View>
            {trip.driver.rating ? (
              <View style={styles.ratingPill}>
                <Ionicons name="star" size={14} color={colors.accent} />
                <Text style={styles.ratingText}>{trip.driver.rating.toFixed(1)}</Text>
              </View>
            ) : (
              <Text style={type.small}>Nouveau</Text>
            )}
            {!isMine ? (
              <UserActions userId={trip.driver.id} name={trip.driver.name} tripId={trip.id} onBlocked={() => navigation.goBack()} />
            ) : null}
          </View>
          {myBooking && !isMine ? (
            <View style={styles.note}>
              <Ionicons name="car-outline" size={18} color={colors.muted} />
              <View style={{ flex: 1 }}>
                <Text style={styles.noteText}>{carLine}</Text>
                {myBooking.vehicle?.plate ? <Text style={styles.plateInline}>{myBooking.vehicle.plate}</Text> : null}
                <Text style={[type.small, { marginTop: 4 }]}>Vérifie la photo et la plaque avant de monter.</Text>
              </View>
            </View>
          ) : null}
          {!trip.autoAccept ? (
            <View style={[styles.note, { backgroundColor: colors.accentSoft }]}>
              <Ionicons name="hand-left-outline" size={18} color={colors.orange} />
              <Text style={styles.noteText}>
                {isMine ? 'Tu valides chaque réservation toi-même.' : `${firstName} valide chaque réservation avant de la confirmer.`}
              </Text>
            </View>
          ) : null}
          {trip.description ? (
            <View style={styles.note}>
              <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.muted} />
              <Text style={styles.noteText}>{trip.description}</Text>
            </View>
          ) : null}
        </Card>

        {/* Passagers (visible uniquement par le conducteur) */}
        {isMine ? (
          <>
            <SectionLabel>{`Passagers (${activePassengers.length})`}</SectionLabel>
            {passengers === null ? (
              <Card>
                <Text style={type.small}>Chargement…</Text>
              </Card>
            ) : passengers.length === 0 ? (
              <Card style={styles.noPassenger}>
                <Ionicons name="people-outline" size={22} color={colors.muted} />
                <Text style={[type.small, { flex: 1, fontSize: 15 }]}>Personne n'a encore réservé ce trajet.</Text>
              </Card>
            ) : (
              <Card style={{ paddingVertical: 4 }}>
                {passengers.map((p, i) => {
                  const st = BOOKING_STATUS[p.status] ?? BOOKING_STATUS.PENDING;
                  const cancelled = p.status === 'CANCELLED';
                  const row = (
                    <View style={styles.passenger}>
                      <Avatar name={p.passengerName} size={44} photoUrl={p.passengerPhotoUrl} />
                      <View style={{ flex: 1, opacity: cancelled ? 0.5 : 1 }}>
                        <Text style={styles.passengerName} numberOfLines={1}>
                          {p.passengerName}
                        </Text>
                        <Text style={type.small}>{formatPhone(p.passengerPhone)}</Text>
                        <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
                          <Badge label={st.label} color={st.color} bg={st.bg} />
                          <Badge label={seatsLabel(p.seatsBooked)} color={colors.text} bg={colors.input} />
                          {p.identityConfirmed === true ? <Badge label="✓ T'a reconnu" color={colors.primary} bg={colors.primarySoft} /> : null}
                          {p.identityConfirmed === false ? <Badge label="A signalé" color={colors.red} bg={colors.redSoft} /> : null}
                        </View>
                      </View>
                      {cancelled ? null : (
                        <ContactButtons
                          phone={p.passengerPhone}
                          message={`Bonjour ${p.passengerName.split(' ')[0]}, c'est ${firstName}, ton conducteur pour ${trip.from} → ${trip.to} (${formatDay(trip.departureAt)} à ${formatTime(trip.departureAt)}).`}
                        />
                      )}
                      <UserActions userId={p.passengerId} name={p.passengerName} tripId={trip.id} />
                    </View>
                  );
                  return (
                    <View key={p.id} style={i < passengers.length - 1 ? styles.passengerBorder : undefined}>
                      {row}
                      {p.status === 'PENDING' ? (
                        <View style={styles.decision}>
                          <Pressable disabled={acting} onPress={() => reject(p)} style={[styles.decisionBtn, styles.refuse]}>
                            <Ionicons name="close" size={18} color={colors.red} />
                            <Text style={[styles.decisionText, { color: colors.red }]}>Refuser</Text>
                          </Pressable>
                          <Pressable disabled={acting} onPress={() => accept(p)} style={[styles.decisionBtn, styles.acceptBtn]}>
                            <Ionicons name="checkmark" size={18} color="#fff" />
                            <Text style={[styles.decisionText, { color: '#fff' }]}>Accepter</Text>
                          </Pressable>
                        </View>
                      ) : null}
                      {p.status === 'COMPLETED' && !p.reviewed ? (
                        <Pressable
                          onPress={() =>
                            navigation.navigate('Review', {
                              tripId: trip.id,
                              reviewedUserId: p.passengerId,
                              name: p.passengerName,
                              subtitle: `Passager · ${trip.from} → ${trip.to}`,
                            })
                          }
                          style={styles.rateBtn}
                        >
                          <Ionicons name="star" size={16} color={colors.primaryDark} />
                          <Text style={styles.rateText}>Noter {p.passengerName.split(' ')[0]}</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  );
                })}
              </Card>
            )}
          </>
        ) : null}
      </ScrollView>

      {/* Barre de réservation fixe */}
      <View style={[styles.bar, { paddingBottom: insets.bottom + spacing.md }]}>
        {canBook ? (
          <>
            <Stepper label="Places" value={seats} onChange={setSeats} min={1} max={trip.seatsAvailable} />
            <View style={styles.totalRow}>
              <View>
                <Text style={type.small}>Total</Text>
                <Text style={styles.total}>{formatPrice(total)}</Text>
              </View>
              <View style={{ flex: 1, marginLeft: spacing.lg, marginTop: -spacing.md }}>
                <Button title="Réserver" icon="checkmark-circle" onPress={book} loading={booking} />
              </View>
            </View>
          </>
        ) : ownerCanEdit ? (
          <View style={{ paddingVertical: spacing.sm }}>
            <Text style={[type.small, { textAlign: 'center', fontWeight: '600' }]}>
              {`${seatsLabel(bookedSeats)} réservée${bookedSeats > 1 ? 's' : ''} · ${trip.seatsAvailable} libre${trip.seatsAvailable > 1 ? 's' : ''}`}
            </Text>
            <View style={styles.ownerRow}>
              <Pressable disabled={acting} onPress={cancelTrip} style={[styles.ownerBtn, { backgroundColor: colors.redSoft }]}>
                <Ionicons name="close-circle-outline" size={20} color={colors.red} />
                <Text style={[styles.ownerText, { color: colors.red }]}>Annuler</Text>
              </Pressable>
              <Pressable disabled={acting} onPress={() => navigation.navigate('EditTrip', { tripId: trip.id })} style={[styles.ownerBtn, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="create-outline" size={20} color={colors.primary} />
                <Text style={[styles.ownerText, { color: colors.primary }]}>Modifier</Text>
              </Pressable>
              <Pressable disabled={acting} onPress={startTrip} style={[styles.ownerBtn, { backgroundColor: colors.primary }]}>
                <Ionicons name="navigate-outline" size={20} color="#fff" />
                <Text style={[styles.ownerText, { color: '#fff' }]}>Démarrer</Text>
              </Pressable>
            </View>
          </View>
        ) : ownerInProgress ? (
          <View style={{ paddingVertical: spacing.sm }}>
            <Text style={[type.small, { textAlign: 'center', fontWeight: '600', marginBottom: spacing.sm }]}>
              {confirmedCount
                ? `${activePassengers.filter((p) => p.identityConfirmed === true).length}/${confirmedCount} passager${confirmedCount > 1 ? 's' : ''} t'${confirmedCount > 1 ? 'ont' : 'a'} reconnu`
                : 'Trajet en cours'}
            </Text>
            <Button title="Terminer le trajet" icon="flag" onPress={completeTrip} loading={acting} />
          </View>
        ) : (
          <View style={styles.blocked}>
            <Ionicons name={isMine ? 'people' : 'lock-closed-outline'} size={20} color={isMine ? colors.primary : colors.muted} />
            <Text style={[styles.blockedText, isMine && { color: colors.text }]}>
              {isMine ? `${seatsLabel(bookedSeats)} réservée${bookedSeats > 1 ? 's' : ''} · ${trip.seatsAvailable} libre${trip.seatsAvailable > 1 ? 's' : ''}` : blocked}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.card, borderRadius: radius.xl, padding: spacing.xl, marginBottom: spacing.md, ...shadow.card },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  dayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.accent,
    paddingHorizontal: 12,
    height: 30,
    borderRadius: radius.pill,
  },
  dayText: { fontWeight: '800', color: colors.primaryDark, fontSize: 13 },
  heroTime: { fontSize: 30, fontWeight: '800', color: colors.text, letterSpacing: -1 },
  heroRoute: { paddingVertical: spacing.sm },
  tiles: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  tile: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, gap: 4, ...shadow.card },
  tileValue: { fontSize: 18, fontWeight: '800', color: colors.text, marginTop: 6, letterSpacing: -0.3 },
  tileLabel: { ...type.small, fontSize: 12 },
  driverRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  driverName: { ...type.heading, fontSize: 20 },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 10,
    height: 30,
    borderRadius: radius.pill,
  },
  ratingText: { fontWeight: '800', color: colors.text },
  note: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: colors.input,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.lg,
  },
  noteText: { flex: 1, color: colors.text, fontSize: 15, lineHeight: 21 },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    ...shadow.float,
  },
  totalRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm },
  total: { fontSize: 24, fontWeight: '800', color: colors.primary, letterSpacing: -0.5 },
  noPassenger: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  passenger: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 14 },
  passengerBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  passengerName: { fontSize: 16, fontWeight: '700', color: colors.text },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  statusText: { fontWeight: '700', color: colors.primary, fontSize: 15 },
  decision: { flexDirection: 'row', gap: spacing.sm, paddingBottom: 14, marginTop: -4 },
  decisionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderRadius: radius.md,
  },
  refuse: { backgroundColor: colors.redSoft },
  acceptBtn: { backgroundColor: colors.primary },
  decisionText: { fontWeight: '700', fontSize: 15 },
  rateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    marginBottom: 14,
    marginTop: -4,
  },
  rateText: { fontWeight: '700', color: colors.primaryDark },
  ownerRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  plateInline: { fontSize: 16, fontWeight: '800', letterSpacing: 1.2, color: colors.text, marginTop: 2 },
  ownerBtn: {
    flex: 1,
    height: 54,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  ownerText: { fontWeight: '700', fontSize: 13 },
  blocked: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: spacing.lg },
  blockedText: { ...type.heading, color: colors.muted },
});
